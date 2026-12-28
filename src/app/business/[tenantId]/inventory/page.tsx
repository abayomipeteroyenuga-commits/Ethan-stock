"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, ArrowDownRight, ArrowUpRight, Boxes, ClipboardList, LoaderCircle, Plus, RefreshCw, Search, ShieldCheck, Warehouse } from "lucide-react";

type WarehouseRow = { id: string; name: string; code: string; branch_id: string; branch_name: string; is_default: boolean };
type Product = { id: string; sku: string; name: string; reorder_level: string; allow_fractional_quantity: boolean; base_unit: string | null };
type Balance = { id: string; warehouse_id: string; product_id: string; quantity_on_hand: string; quantity_reserved: string; available_quantity: string; average_unit_cost: string; sku: string; product_name: string; reorder_level: string; base_unit: string | null; warehouse_name: string; branch_name: string };
type Movement = { id: string; movement_type: string; quantity_delta: string; unit_cost: string; notes: string | null; occurred_at: string; product_name: string; sku: string; warehouse_name: string };
type InventoryData = { tenant: { id: string; name: string; base_currency: string }; warehouses: WarehouseRow[]; products: Product[]; balances: Balance[]; movements: Movement[] };
type Line = { productId: string; quantityDelta: string; unitCost: string };

const blankLine = (): Line => ({ productId: "", quantityDelta: "", unitCost: "0" });
function amount(value: string | number, currency: string) {
  try { return new Intl.NumberFormat("en-NG", { style: "currency", currency, maximumFractionDigits: 2 }).format(Number(value)); }
  catch { return String(value); }
}
function quantity(value: string, unit?: string | null) {
  return Number(value).toLocaleString("en-NG", { maximumFractionDigits: 4 }) + (unit ? " " + unit : "");
}

export default function InventoryPage() {
  const params = useParams<{ tenantId: string }>();
  const tenantId = params.tenantId;
  const [data, setData] = useState<InventoryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [warehouseId, setWarehouseId] = useState("");
  const [reason, setReason] = useState("Opening stock / physical count");
  const [lines, setLines] = useState<Line[]>([blankLine()]);
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/inventory?tenantId=" + encodeURIComponent(tenantId), { cache: "no-store" });
      const result = await response.json();
      if (response.status === 401) { window.location.assign("/auth/sign-in"); return; }
      if (!response.ok) throw new Error(result.error || "Could not load inventory.");
      setData(result);
      setWarehouseId((current) => current || result.warehouses?.find((w: WarehouseRow) => w.is_default)?.id || result.warehouses?.[0]?.id || "");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not load inventory."); }
    finally { setLoading(false); }
  }, [tenantId]);

  useEffect(() => { void load(); }, [load]);

  const lowStock = useMemo(() => (data?.balances ?? []).filter((row) => Number(row.available_quantity) <= Number(row.reorder_level)), [data]);
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (data?.balances ?? []).filter((row) => (!warehouseId || row.warehouse_id === warehouseId) &&
      (!term || [row.product_name, row.sku, row.warehouse_name, row.branch_name].some((v) => v?.toLowerCase().includes(term))));
  }, [data, search, warehouseId]);

  function updateLine(index: number, key: keyof Line, value: string) {
    setLines((current) => current.map((line, i) => i === index ? { ...line, [key]: value } : line));
  }

  async function postAdjustment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/inventory", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenantId, warehouseId, reason, requestId: crypto.randomUUID(), items: lines }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not post stock adjustment.");
      setNotice("Adjustment " + result.adjustment.number + " posted successfully. The stock ledger and balances have been updated.");
      setLines([blankLine()]); await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Could not post adjustment."); }
    finally { setSaving(false); }
  }

  const totalUnits = (data?.balances ?? []).reduce((sum, row) => sum + Number(row.quantity_on_hand), 0);
  const stockValue = (data?.balances ?? []).reduce((sum, row) => sum + Number(row.quantity_on_hand) * Number(row.average_unit_cost), 0);

  return (
    <main className="min-h-screen bg-[#f4f7fc]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
          <Link href={"/business/" + tenantId + "/products"} className="flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-blue-700"><ArrowLeft size={17}/> Products</Link>
          <div className="text-sm font-black tracking-tight text-[#101d3a]">ETHAN <span className="text-[#2455d6]">STOCK</span></div>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-5 py-9 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div><p className="text-xs font-bold uppercase tracking-[.18em] text-blue-700">Inventory control</p><h1 className="mt-2 text-3xl font-black tracking-tight text-[#101d3a] sm:text-4xl">Stock management</h1><p className="mt-2 text-slate-500">{data?.tenant.name || "Your business"} · Quantities, valuation, adjustments and movement history.</p></div>
          <button onClick={() => void load()} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 hover:border-blue-300"><RefreshCw size={16}/> Refresh inventory</button>
        </div>
        {notice && <p role="status" className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">{notice}</p>}
        {error && <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}

        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-bold uppercase tracking-wider text-slate-400">Tracked products</p><p className="mt-2 text-3xl font-black text-[#101d3a]">{data?.products.length ?? "—"}</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-bold uppercase tracking-wider text-slate-400">Units on hand</p><p className="mt-2 text-3xl font-black text-[#101d3a]">{data ? totalUnits.toLocaleString("en-NG",{maximumFractionDigits:2}) : "—"}</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-bold uppercase tracking-wider text-slate-400">Estimated stock value</p><p className="mt-2 text-2xl font-black text-[#101d3a]">{data ? amount(stockValue,data.tenant.base_currency) : "—"}</p></div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5"><p className="text-xs font-bold uppercase tracking-wider text-amber-700">Low / reorder alerts</p><p className="mt-2 text-3xl font-black text-amber-900">{data ? lowStock.length : "—"}</p></div>
        </div>

        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-start gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><ClipboardList size={20}/></span><div><h2 className="text-lg font-extrabold text-[#101d3a]">Record stock adjustment</h2><p className="mt-1 text-sm text-slate-500">Enter positive quantities to add stock and negative quantities to reduce stock. Posting writes an auditable ledger entry.</p></div></div>
          <form onSubmit={postAdjustment} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold text-slate-700">Warehouse *<select required value={warehouseId} onChange={e=>setWarehouseId(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-blue-500"><option value="">Select warehouse</option>{data?.warehouses.map(w=><option key={w.id} value={w.id}>{w.name} · {w.branch_name}</option>)}</select></label>
              <label className="text-sm font-semibold text-slate-700">Reason / reference *<input required maxLength={240} value={reason} onChange={e=>setReason(e.target.value)} placeholder="Opening stock, physical count, damaged goods…" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"/></label>
            </div>
            {lines.map((line,index)=><div key={index} className="grid gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-end">
              <label className="text-sm font-semibold text-slate-700">Product *<select required value={line.productId} onChange={e=>updateLine(index,"productId",e.target.value)} className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-3"><option value="">Choose product</option>{data?.products.map(p=><option key={p.id} value={p.id}>{p.name} · {p.sku}</option>)}</select></label>
              <label className="text-sm font-semibold text-slate-700">Quantity change *<input required inputMode="decimal" value={line.quantityDelta} onChange={e=>updateLine(index,"quantityDelta",e.target.value)} placeholder="+10 or -2" className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-3"/></label>
              <label className="text-sm font-semibold text-slate-700">Unit cost ({data?.tenant.base_currency || "NGN"})<input inputMode="decimal" value={line.unitCost} onChange={e=>updateLine(index,"unitCost",e.target.value)} placeholder="0.00" className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-3"/></label>
              <button type="button" disabled={lines.length===1} onClick={()=>setLines(current=>current.filter((_,i)=>i!==index))} className="rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm font-bold text-slate-500 disabled:opacity-40">Remove</button>
            </div>)}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button type="button" onClick={()=>setLines(current=>[...current,blankLine()])} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"><Plus size={17}/> Add another product</button>
              <button disabled={saving || !warehouseId || !data?.products.length} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2455d6] px-6 py-3 font-bold text-white hover:bg-blue-800 disabled:opacity-50">{saving?<LoaderCircle size={18} className="animate-spin"/>:<ShieldCheck size={18}/>}Post adjustment</button>
            </div>
          </form>
        </section>

        <section className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-lg font-extrabold text-[#101d3a]">Inventory balances</h2><p className="mt-1 text-sm text-slate-500">Live stock by product and warehouse.</p></div><div className="flex flex-col gap-2 sm:flex-row"><div className="relative"><Search size={16} className="absolute left-3 top-3.5 text-slate-400"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search stock…" className="w-full rounded-xl border border-slate-200 py-3 pl-9 pr-3 text-sm sm:w-56"/></div><select value={warehouseId} onChange={e=>setWarehouseId(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm"><option value="">All warehouses</option>{data?.warehouses.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></div></div>
          {loading?<div className="p-10 text-sm text-slate-500"><LoaderCircle className="mr-2 inline animate-spin" size={17}/>Loading stock…</div>:filtered.length?<div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500"><tr><th className="px-5 py-4">Product</th><th className="px-5 py-4">Warehouse / branch</th><th className="px-5 py-4">On hand</th><th className="px-5 py-4">Reserved</th><th className="px-5 py-4">Available</th><th className="px-5 py-4">Avg. cost</th><th className="px-5 py-4">Stock status</th></tr></thead><tbody className="divide-y divide-slate-100">{filtered.map(row=>{const low=Number(row.available_quantity)<=Number(row.reorder_level);return <tr key={row.id} className="hover:bg-slate-50/70"><td className="px-5 py-4"><p className="font-bold text-[#101d3a]">{row.product_name}</p><p className="mt-1 text-xs text-slate-400">{row.sku}</p></td><td className="px-5 py-4"><p className="font-semibold text-slate-700">{row.warehouse_name}</p><p className="mt-1 text-xs text-slate-400">{row.branch_name}</p></td><td className="px-5 py-4 font-bold">{quantity(row.quantity_on_hand,row.base_unit)}</td><td className="px-5 py-4 text-slate-600">{quantity(row.quantity_reserved,row.base_unit)}</td><td className="px-5 py-4 font-bold text-[#101d3a]">{quantity(row.available_quantity,row.base_unit)}</td><td className="px-5 py-4 text-slate-600">{amount(row.average_unit_cost,data?.tenant.base_currency||"NGN")}</td><td className="px-5 py-4"><span className={low?"rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800":"rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700"}>{low?"Reorder":"Healthy"}</span></td></tr>})}</tbody></table></div>:<div className="px-6 py-14 text-center"><Warehouse size={28} className="mx-auto text-slate-300"/><h3 className="mt-3 font-extrabold text-[#101d3a]">No stock balances yet</h3><p className="mt-2 text-sm text-slate-500">Post an opening stock adjustment to establish your first inventory balances.</p></div>}
        </section>

        <section className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-5"><h2 className="text-lg font-extrabold text-[#101d3a]">Recent stock movements</h2><p className="mt-1 text-sm text-slate-500">Append-only inventory activity log.</p></div>
          {data?.movements.length?<div className="divide-y divide-slate-100">{data.movements.slice(0,30).map(m=><div key={m.id} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-center gap-3"><span className={Number(m.quantity_delta)>0?"flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700":"flex h-9 w-9 items-center justify-center rounded-lg bg-rose-50 text-rose-700"}>{Number(m.quantity_delta)>0?<ArrowUpRight size={18}/>:<ArrowDownRight size={18}/>}</span><div><p className="font-bold text-[#101d3a]">{m.product_name} <span className="font-normal text-slate-400">· {m.sku}</span></p><p className="mt-1 text-xs text-slate-400">{m.warehouse_name} · {m.notes||m.movement_type} · {new Date(m.occurred_at).toLocaleString()}</p></div></div><p className={Number(m.quantity_delta)>0?"font-black text-emerald-700":"font-black text-rose-700"}>{Number(m.quantity_delta)>0?"+":""}{Number(m.quantity_delta).toLocaleString("en-NG",{maximumFractionDigits:4})}</p></div>)}</div>:<p className="p-8 text-center text-sm text-slate-500">Stock movements will appear here after your first adjustment.</p>}
        </section>
      </div>
    </main>
  );
}
