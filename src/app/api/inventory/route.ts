import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { withUserTransaction } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DECIMAL = /^\d{1,12}(?:\.\d{1,4})?$/;

async function userSession() {
  const { data } = await auth.getSession();
  return data?.user ?? null;
}
function error(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}
function clean(value: unknown, max = 200) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function GET(request: Request) {
  const user = await userSession();
  if (!user) return error("Please sign in to continue.", 401);
  const tenantId = new URL(request.url).searchParams.get("tenantId") || "";
  if (!UUID.test(tenantId)) return error("A valid business workspace is required.");

  try {
    const result = await withUserTransaction(user.id, async (client) => {
      const tenant = await client.query(
        "SELECT id, name, base_currency FROM tenants WHERE id=$1 AND status='active'",
        [tenantId],
      );
      if (!tenant.rowCount) return null;
      const [warehouses, products, balances, movements] = await Promise.all([
        client.query(
          "SELECT w.id, w.name, w.code, w.branch_id, b.name AS branch_name, w.is_default FROM warehouses w JOIN branches b ON b.tenant_id=w.tenant_id AND b.id=w.branch_id WHERE w.tenant_id=$1 AND w.is_active=true ORDER BY w.is_default DESC, w.name",
          [tenantId],
        ),
        client.query(
          "SELECT p.id, p.sku, p.name, p.reorder_level, p.allow_fractional_quantity, u.unit_name AS base_unit FROM products p LEFT JOIN product_units u ON u.tenant_id=p.tenant_id AND u.product_id=p.id AND u.is_base_unit=true WHERE p.tenant_id=$1 AND p.is_active=true AND p.track_inventory=true ORDER BY p.name LIMIT 1000",
          [tenantId],
        ),
        client.query(
          "SELECT ib.id, ib.warehouse_id, ib.product_id, ib.quantity_on_hand::text, ib.quantity_reserved::text, (ib.quantity_on_hand-ib.quantity_reserved)::text AS available_quantity, ib.average_unit_cost::text, p.sku, p.name AS product_name, p.reorder_level::text, u.unit_name AS base_unit, w.name AS warehouse_name, b.name AS branch_name FROM inventory_balances ib JOIN products p ON p.tenant_id=ib.tenant_id AND p.id=ib.product_id JOIN warehouses w ON w.tenant_id=ib.tenant_id AND w.id=ib.warehouse_id JOIN branches b ON b.tenant_id=ib.tenant_id AND b.id=ib.branch_id LEFT JOIN product_units u ON u.tenant_id=p.tenant_id AND u.product_id=p.id AND u.is_base_unit=true WHERE ib.tenant_id=$1 ORDER BY p.name, w.name LIMIT 2000",
          [tenantId],
        ),
        client.query(
          "SELECT sm.id, sm.movement_type, sm.quantity_delta::text, sm.unit_cost::text, sm.notes, sm.occurred_at, p.name AS product_name, p.sku, w.name AS warehouse_name FROM stock_movements sm JOIN products p ON p.tenant_id=sm.tenant_id AND p.id=sm.product_id JOIN warehouses w ON w.tenant_id=sm.tenant_id AND w.id=sm.warehouse_id WHERE sm.tenant_id=$1 ORDER BY sm.occurred_at DESC LIMIT 100",
          [tenantId],
        ),
      ]);
      return { tenant: tenant.rows[0], warehouses: warehouses.rows, products: products.rows, balances: balances.rows, movements: movements.rows };
    });
    if (!result) return error("Business workspace not found or access denied.", 404);
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("ETHAN STOCK inventory GET failed", err);
    return error("We could not load inventory. Please try again.", 500);
  }
}

export async function POST(request: Request) {
  const user = await userSession();
  if (!user) return error("Please sign in to continue.", 401);
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return error("Submit valid inventory details."); }

  const tenantId = clean(body.tenantId, 64);
  const warehouseId = clean(body.warehouseId, 64);
  const reason = clean(body.reason, 240);
  const requestId = clean(body.requestId, 64);
  const items = Array.isArray(body.items) ? body.items.slice(0, 100) as Array<Record<string, unknown>> : [];
  if (!UUID.test(tenantId) || !UUID.test(warehouseId) || !UUID.test(requestId)) return error("A valid business, warehouse and request reference are required.");
  if (!reason || items.length === 0) return error("Add a reason and at least one product.");

  const normalized: Array<{ productId: string; quantity: string; unitCost: string }> = [];
  const seen = new Set<string>();
  for (const item of items) {
    const productId = clean(item.productId, 64);
    const quantity = clean(item.quantityDelta, 24);
    const unitCost = clean(item.unitCost, 24) || "0";
    if (!UUID.test(productId) || !DECIMAL.test(quantity) || Number(quantity) === 0 || !DECIMAL.test(unitCost)) {
      return error("Each line needs a valid product, non-zero quantity and valid unit cost.");
    }
    if (seen.has(productId)) return error("Each product may appear only once in an adjustment.");
    seen.add(productId);
    normalized.push({ productId, quantity, unitCost });
  }

  try {
    const adjustment = await withUserTransaction(user.id, async (client) => {
      const warehouse = await client.query(
        "SELECT id, branch_id FROM warehouses WHERE tenant_id=$1 AND id=$2 AND is_active=true",
        [tenantId, warehouseId],
      );
      if (!warehouse.rowCount) throw new Error("WAREHOUSE_NOT_FOUND");

      const adjustmentNumber = "ADJ-" + requestId.replaceAll("-", "").slice(0, 12).toUpperCase();
      const header = await client.query(
        "INSERT INTO stock_adjustments (tenant_id, branch_id, warehouse_id, adjustment_number, status, reason, created_by) VALUES ($1,$2,$3,$4,'draft',$5,$6) RETURNING id, adjustment_number",
        [tenantId, warehouseId ? warehouse.rows[0].branch_id : null, warehouseId, adjustmentNumber, reason, user.id],
      );
      const adjustmentId = header.rows[0].id;

      for (const item of normalized) {
        const product = await client.query(
          "SELECT id, track_inventory FROM products WHERE tenant_id=$1 AND id=$2 AND is_active=true FOR UPDATE",
          [tenantId, item.productId],
        );
        if (!product.rowCount || !product.rows[0].track_inventory) throw new Error("INVALID_PRODUCT");

        await client.query(
          "INSERT INTO inventory_balances (tenant_id, branch_id, warehouse_id, product_id, quantity_on_hand, quantity_reserved, average_unit_cost) VALUES ($1,$2,$3,$4,0,0,0) ON CONFLICT (tenant_id,warehouse_id,product_id) DO NOTHING",
          [tenantId, warehouse.rows[0].branch_id, warehouseId, item.productId],
        );
        const balance = await client.query(
          "SELECT quantity_on_hand, quantity_reserved, average_unit_cost FROM inventory_balances WHERE tenant_id=$1 AND warehouse_id=$2 AND product_id=$3 FOR UPDATE",
          [tenantId, warehouseId, item.productId],
        );
        const current = balance.rows[0];
        const delta = Number(item.quantity);
        const valuation = await client.query(
          "SELECT (quantity_on_hand + $4::numeric < quantity_reserved) AS insufficient, CASE WHEN $4::numeric > 0 AND quantity_on_hand + $4::numeric > 0 THEN ((quantity_on_hand * average_unit_cost) + ($4::numeric * $5::numeric)) / (quantity_on_hand + $4::numeric) ELSE average_unit_cost END::numeric(18,4)::text AS next_cost FROM inventory_balances WHERE tenant_id=$1 AND warehouse_id=$2 AND product_id=$3",
          [tenantId, warehouseId, item.productId, item.quantity, item.unitCost],
        );
        if (valuation.rows[0].insufficient) throw new Error("INSUFFICIENT_STOCK");

        await client.query(
          "INSERT INTO stock_adjustment_items (tenant_id, adjustment_id, product_id, quantity_delta, unit_cost) VALUES ($1,$2,$3,$4,$5)",
          [tenantId, adjustmentId, item.productId, item.quantity, item.unitCost],
        );
        await client.query(
          "UPDATE inventory_balances SET quantity_on_hand=quantity_on_hand+$4, average_unit_cost=$5::numeric, updated_at=now() WHERE tenant_id=$1 AND warehouse_id=$2 AND product_id=$3",
          [tenantId, warehouseId, item.productId, item.quantity, valuation.rows[0].next_cost],
        );
        await client.query(
          "INSERT INTO stock_movements (tenant_id, branch_id, warehouse_id, product_id, movement_type, quantity_delta, unit_cost, reference_type, reference_id, idempotency_key, notes, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7,'stock_adjustment',$8,$9,$10,$11)",
          [tenantId, warehouse.rows[0].branch_id, warehouseId, item.productId, delta > 0 ? "adjustment_in" : "adjustment_out", item.quantity, item.unitCost, adjustmentId, requestId + ":" + item.productId, reason, user.id],
        );
      }
      await client.query(
        "UPDATE stock_adjustments SET status='posted', posted_at=now() WHERE tenant_id=$1 AND id=$2",
        [tenantId, adjustmentId],
      );
      return { id: adjustmentId, number: adjustmentNumber, lineCount: normalized.length };
    });
    return NextResponse.json({ adjustment }, { status: 201 });
  } catch (err) {
    const message = (err as Error).message;
    if (message === "WAREHOUSE_NOT_FOUND") return error("Warehouse not found or inactive.", 404);
    if (message === "INVALID_PRODUCT") return error("One or more products are invalid or do not track inventory.");
    if (message === "INSUFFICIENT_STOCK") return error("This adjustment would reduce stock below the reserved quantity.", 409);
    if ((err as { code?: string })?.code === "23505") return error("This adjustment request has already been processed.", 409);
    console.error("ETHAN STOCK adjustment failed", err);
    return error("We could not post this stock adjustment. No stock was changed.", 500);
  }
}
