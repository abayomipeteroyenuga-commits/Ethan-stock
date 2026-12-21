import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { withUserTransaction } from "@/lib/db";

export const runtime = "nodejs";

async function currentUser() {
  const { data } = await auth.getSession();
  return data?.user ?? null;
}

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const businesses = await withUserTransaction(user.id, async (client) => {
      const result = await client.query(
        "SELECT t.id, t.name, t.legal_name, t.country_code, t.base_currency, t.timezone, t.status, m.role_key, (SELECT count(*)::int FROM branches b WHERE b.tenant_id=t.id AND b.is_active=true) AS branch_count FROM tenants t JOIN tenant_memberships m ON m.tenant_id=t.id WHERE m.user_id=$1 AND m.status='active' ORDER BY t.created_at DESC",
        [user.id],
      );
      return result.rows;
    });
    return NextResponse.json({ businesses });
  } catch (error) {
    console.error("ETHAN STOCK onboarding GET failed", error);
    return NextResponse.json({ error: "We could not load your business workspaces." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Please submit valid business details." }, { status: 400 });
  }

  const name = typeof body.businessName === "string" ? body.businessName.trim() : "";
  const legalName = typeof body.legalName === "string" ? body.legalName.trim() : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const branchName = typeof body.branchName === "string" && body.branchName.trim() ? body.branchName.trim() : "Head Office";
  const address = typeof body.address === "string" ? body.address.trim() : "";
  const city = typeof body.city === "string" ? body.city.trim() : "";
  const state = typeof body.state === "string" ? body.state.trim() : "";

  if (name.length < 2 || name.length > 120) {
    return NextResponse.json({ error: "Business name must be between 2 and 120 characters." }, { status: 400 });
  }
  if (legalName.length > 160 || phone.length > 40 || branchName.length > 120 || address.length > 240 || city.length > 100 || state.length > 100) {
    return NextResponse.json({ error: "One or more business details are too long." }, { status: 400 });
  }

  const slugBase = name.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "business";
  const slug = slugBase + "-" + crypto.randomUUID().slice(0, 8);

  try {
    const business = await withUserTransaction(user.id, async (client) => {
      const tenant = await client.query(
        "INSERT INTO tenants (name, slug, created_by, legal_name, country_code, base_currency, timezone, status) VALUES ($1,$2,$3,$4,'NG','NGN','Africa/Lagos','active') RETURNING id, name, slug, base_currency, timezone",
        [name, slug, user.id, legalName || null],
      );
      const tenantId = tenant.rows[0].id as string;

      await client.query(
        "INSERT INTO tenant_memberships (tenant_id, user_id, role_key, status, joined_at) VALUES ($1,$2,'business_owner','active',now())",
        [tenantId, user.id],
      );
      await client.query(
        "INSERT INTO user_profiles (user_id, display_name, phone) VALUES ($1,$2,$3) ON CONFLICT (user_id) DO UPDATE SET display_name=EXCLUDED.display_name, phone=COALESCE(EXCLUDED.phone,user_profiles.phone), updated_at=now()",
        [user.id, user.name || null, phone || null],
      );
      await client.query(
        "INSERT INTO tenant_settings (tenant_id, tax_enabled, default_tax_rate, allow_negative_stock, inventory_cost_method, settings) VALUES ($1,false,0,false,'weighted_average','{}'::jsonb)",
        [tenantId],
      );
      const branch = await client.query(
        "INSERT INTO branches (tenant_id, code, name, phone, email, address, city, state, country_code, is_head_office, is_active) VALUES ($1,'HQ',$2,$3,$4,$5,$6,$7,'NG',true,true) RETURNING id, name",
        [tenantId, branchName, phone || null, user.email || null, address || null, city || null, state || null],
      );
      await client.query(
        "INSERT INTO warehouses (tenant_id, branch_id, code, name, is_default, is_active) VALUES ($1,$2,'MAIN','Main Warehouse',true,true)",
        [tenantId, branch.rows[0].id],
      );
      return { ...tenant.rows[0], branch: branch.rows[0] };
    });
    return NextResponse.json({ business }, { status: 201 });
  } catch (error) {
    console.error("ETHAN STOCK business creation failed", error);
    return NextResponse.json({ error: "We could not create your business workspace. Please try again." }, { status: 500 });
  }
}
