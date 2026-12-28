import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { withUserTransaction } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SKU = /^[A-Z0-9][A-Z0-9._/-]{0,59}$/;
const BARCODE = /^[0-9A-Za-z-]{3,80}$/;
const MONEY = /^\d{1,12}(?:\.\d{1,4})?$/;

async function signedInUser() {
  const { data } = await auth.getSession();
  return data?.user ?? null;
}

function clean(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function GET(request: Request) {
  const user = await signedInUser();
  if (!user) return jsonError("Please sign in to continue.", 401);
  const tenantId = new URL(request.url).searchParams.get("tenantId") || "";
  if (!UUID.test(tenantId)) return jsonError("A valid business workspace is required.");

  try {
    const data = await withUserTransaction(user.id, async (client) => {
      const tenant = await client.query(
        "SELECT id, name, base_currency FROM tenants WHERE id=$1 AND status='active'",
        [tenantId],
      );
      if (!tenant.rowCount) return null;

      const [categories, products] = await Promise.all([
        client.query(
          "SELECT c.id, c.name, c.description, c.parent_id, c.is_active, count(p.id)::int AS product_count FROM product_categories c LEFT JOIN products p ON p.tenant_id=c.tenant_id AND p.category_id=c.id AND p.is_active=true WHERE c.tenant_id=$1 AND c.is_active=true GROUP BY c.id ORDER BY c.name",
          [tenantId],
        ),
        client.query(
          "SELECT p.id, p.sku, p.name, p.description, p.brand, p.product_type, p.track_inventory, p.allow_fractional_quantity, p.reorder_level, p.is_active, p.category_id, c.name AS category_name, u.unit_name AS base_unit, (SELECT b.barcode FROM product_barcodes b WHERE b.tenant_id=p.tenant_id AND b.product_id=p.id ORDER BY b.created_at LIMIT 1) AS barcode, (SELECT pr.amount::text FROM product_prices pr WHERE pr.tenant_id=p.tenant_id AND pr.product_id=p.id AND pr.price_type='retail' AND pr.valid_to IS NULL ORDER BY pr.valid_from DESC LIMIT 1) AS retail_price, (SELECT pr.amount::text FROM product_prices pr WHERE pr.tenant_id=p.tenant_id AND pr.product_id=p.id AND pr.price_type='cost' AND pr.valid_to IS NULL ORDER BY pr.valid_from DESC LIMIT 1) AS cost_price, p.created_at FROM products p LEFT JOIN product_categories c ON c.tenant_id=p.tenant_id AND c.id=p.category_id LEFT JOIN product_units u ON u.tenant_id=p.tenant_id AND u.product_id=p.id AND u.is_base_unit=true WHERE p.tenant_id=$1 ORDER BY p.created_at DESC LIMIT 500",
          [tenantId],
        ),
      ]);
      return { tenant: tenant.rows[0], categories: categories.rows, products: products.rows };
    });

    if (!data) return jsonError("Business workspace not found or access denied.", 404);
    return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("ETHAN STOCK catalogue GET failed", error);
    return jsonError("We could not load the product catalogue. Please try again.", 500);
  }
}

export async function POST(request: Request) {
  const user = await signedInUser();
  if (!user) return jsonError("Please sign in to continue.", 401);

  let body: Record<string, unknown>;
  try { body = await request.json(); }
  catch { return jsonError("Please submit valid catalogue details."); }

  const tenantId = clean(body.tenantId, 64);
  const action = clean(body.action, 20);

  if (!UUID.test(tenantId)) return jsonError("A valid business workspace is required.");

  if (action === "category") {
    const name = clean(body.name, 100);
    const description = clean(body.description, 500);
    if (name.length < 2) return jsonError("Category name must contain at least 2 characters.");
    try {
      const category = await withUserTransaction(user.id, async (client) => {
        const result = await client.query(
          "INSERT INTO product_categories (tenant_id, name, description) VALUES ($1,$2,$3) RETURNING id, name, description, is_active",
          [tenantId, name, description || null],
        );
        return result.rows[0];
      });
      return NextResponse.json({ category }, { status: 201 });
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code === "23505") return jsonError("A category with this name already exists.", 409);
      console.error("ETHAN STOCK category creation failed", error);
      return jsonError("We could not create this category. Check your access and try again.", 500);
    }
  }

  if (action !== "product") return jsonError("Unsupported catalogue action.");

  const name = clean(body.name, 160);
  const sku = clean(body.sku, 60).toUpperCase();
  const description = clean(body.description, 2000);
  const brand = clean(body.brand, 100);
  const productType = clean(body.productType, 20) || "stock";
  const categoryId = clean(body.categoryId, 64);
  const unitName = clean(body.unitName, 40) || "Piece";
  const unitCode = clean(body.unitCode, 12).toUpperCase() || "PCS";
  const barcode = clean(body.barcode, 80);
  const retailPrice = clean(body.retailPrice, 20);
  const costPrice = clean(body.costPrice, 20);
  const wholesalePrice = clean(body.wholesalePrice, 20);
  const reorderLevel = clean(body.reorderLevel, 20) || "0";
  const trackInventory = body.trackInventory !== false && productType === "stock";
  const allowFractional = body.allowFractionalQuantity === true;

  if (name.length < 2) return jsonError("Product name must contain at least 2 characters.");
  if (!SKU.test(sku)) return jsonError("SKU is required and may contain letters, numbers, dots, underscores, slashes or hyphens.");
  if (!["stock", "service", "bundle"].includes(productType)) return jsonError("Choose a valid product type.");
  if (categoryId && !UUID.test(categoryId)) return jsonError("Choose a valid product category.");
  if (unitName.length < 1 || !/^[A-Z0-9_-]+$/.test(unitCode)) return jsonError("Enter a valid base unit.");
  if (barcode && !BARCODE.test(barcode)) return jsonError("Barcode must contain 3–80 letters, numbers or hyphens.");
  if (!MONEY.test(retailPrice) || Number(retailPrice) < 0) return jsonError("Enter a valid retail price.");
  if ((costPrice && (!MONEY.test(costPrice) || Number(costPrice) < 0)) ||
      (wholesalePrice && (!MONEY.test(wholesalePrice) || Number(wholesalePrice) < 0)) ||
      !MONEY.test(reorderLevel) || Number(reorderLevel) < 0) {
    return jsonError("Check the cost, wholesale and reorder values.");
  }

  try {
    const product = await withUserTransaction(user.id, async (client) => {
      const tenant = await client.query(
        "SELECT id, base_currency FROM tenants WHERE id=$1 AND status='active'",
        [tenantId],
      );
      if (!tenant.rowCount) throw new Error("WORKSPACE_NOT_FOUND");

      const inserted = await client.query(
        "INSERT INTO products (tenant_id, category_id, sku, name, description, brand, product_type, track_inventory, allow_fractional_quantity, reorder_level) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id, sku, name, product_type, is_active",
        [tenantId, categoryId || null, sku, name, description || null, brand || null, productType, trackInventory, allowFractional, reorderLevel],
      );
      const productId = inserted.rows[0].id;
      const unit = await client.query(
        "INSERT INTO product_units (tenant_id, product_id, unit_name, unit_code, conversion_to_base, is_base_unit) VALUES ($1,$2,$3,$4,1,true) RETURNING id",
        [tenantId, productId, unitName, unitCode],
      );
      if (barcode) {
        await client.query(
          "INSERT INTO product_barcodes (tenant_id, product_id, unit_id, barcode, barcode_type) VALUES ($1,$2,$3,$4,$5)",
          [tenantId, productId, unit.rows[0].id, barcode, clean(body.barcodeType, 20) || "EAN13"],
        );
      }
      const prices = [
        ["retail", retailPrice],
        ["cost", costPrice],
        ["wholesale", wholesalePrice],
      ] as const;
      for (const [priceType, amount] of prices) {
        if (!amount) continue;
        await client.query(
          "INSERT INTO product_prices (tenant_id, product_id, unit_id, price_type, currency, amount) VALUES ($1,$2,$3,$4,$5,$6)",
          [tenantId, productId, unit.rows[0].id, priceType, tenant.rows[0].base_currency, amount],
        );
      }
      return { ...inserted.rows[0], base_unit: unitName, barcode: barcode || null, retail_price: retailPrice, currency: tenant.rows[0].base_currency };
    });
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === "23505") return jsonError("This SKU or barcode is already in use in this business.", 409);
    if ((error as Error).message === "WORKSPACE_NOT_FOUND") return jsonError("Business workspace not found or access denied.", 404);
    console.error("ETHAN STOCK product creation failed", error);
    return jsonError("We could not save this product. Check the SKU and barcode, then try again.", 500);
  }
}

export async function PATCH(request: Request) {
  const user = await signedInUser();
  if (!user) return jsonError("Please sign in to continue.", 401);

  let body: Record<string, unknown>;
  try { body = await request.json(); }
  catch { return jsonError("Please submit valid product details."); }

  const tenantId = clean(body.tenantId, 64);
  const productId = clean(body.productId, 64);
  if (!UUID.test(tenantId) || !UUID.test(productId)) return jsonError("A valid business and product are required.");

  const name = clean(body.name, 160);
  const description = clean(body.description, 2000);
  const brand = clean(body.brand, 100);
  const categoryId = clean(body.categoryId, 64);
  const active = typeof body.isActive === "boolean" ? body.isActive : null;
  if (name.length < 2 || (categoryId && !UUID.test(categoryId)) || active === null) {
    return jsonError("Provide a valid product name, category and status.");
  }

  try {
    const product = await withUserTransaction(user.id, async (client) => {
      const result = await client.query(
        "UPDATE products SET name=$3, description=$4, brand=$5, category_id=$6, is_active=$7, updated_at=now() WHERE tenant_id=$1 AND id=$2 RETURNING id, sku, name, description, brand, category_id, is_active",
        [tenantId, productId, name, description || null, brand || null, categoryId || null, active],
      );
      return result.rows[0] ?? null;
    });
    if (!product) return jsonError("Product not found or access denied.", 404);
    return NextResponse.json({ product });
  } catch (error) {
    console.error("ETHAN STOCK product update failed", error);
    return jsonError("We could not update this product. Please try again.", 500);
  }
}
