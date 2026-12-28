"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, Barcode, Boxes, Check, ChevronDown, CirclePlus, Layers3, LoaderCircle, Package, Plus, Search, Tags, X } from "lucide-react";

type Category = { id: string; name: string; description: string | null; product_count: number };
type Product = {
  id: string; sku: string; name: string; description: string | null; brand: string | null;
  product_type: string; track_inventory: boolean; allow_fractional_quantity: boolean;
  reorder_level: string; is_active: boolean; category_id: string | null; category_name: string | null;
  base_unit: string | null; barcode: string | null; retail_price: string | null; cost_price: string | null;
};
type Catalog = { tenant: { id: string; name: string; base_currency: string }; categories: Category[]; products: Product[] };

const initialForm = {
  name: "", sku: "", description: "", brand: "", categoryId: "", productType: "stock",
  unitName: "Piece", unitCode: "PCS", barcode: "", barcodeType: "EAN13",
  retailPrice: "", costPrice: "", wholesalePrice: "", reorderLevel: "0",
  trackInventory: true, allowFractionalQuantity: false,
};

function money(value: string | null, currency: string) {
  if (value === null || value === "") return "—";
  try { return new Intl.NumberFormat("en-NG", { style: "currency", currency, maximumFractionDigits: 2 }).format(Number(value)); }
  catch { return value; }
}

export default function ProductsPage() {
  const params = useParams<{ tenantId: string }>();
  const tenantId = params.tenantId;
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [showProductForm, setShowProductForm] = useState(false);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [categoryName, setCategoryName] = useState("");
  const [categoryDescription, setCategoryDescription] = useState("");
  const [form, setForm] = useState(initialForm);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch(`/api/catalog?tenantId=${encodeURIComponent(tenantId)}`, { cache: "no-store" });
      const data = await response.json();
      if (response.status === 401) { window.location.assign("/auth/sign-in"); return; }
      if (!response.ok) throw new Error(data.error || "Could not load catalogue.");
      setCatalog(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load catalogue.");
    } finally { setLoading(false); }
  }, [tenantId]);

  useEffect(() => { void load(); }, [load]);

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (catalog?.products ?? []).filter((product) => {
      const matchesSearch = !term || [product.name, product.sku, product.barcode, product.brand, product.category_name]
        .some((value) => value?.toLowerCase().includes(term));
      const matchesCategory = categoryFilter === "all" || product.category_id === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [catalog, search, categoryFilter]);

  async function createCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/catalog", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "category", tenantId, name: categoryName, description: categoryDescription }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not create category.");
      setCategoryName(""); setCategoryDescription(""); setShowCategoryForm(false);
      setNotice("Product category created."); await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Could not create category."); }
    finally { setSaving(false); }
  }

  async function createProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/catalog", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "product", tenantId, ...form }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save product.");
      setForm(initialForm); setShowProductForm(false);
      setNotice(`${data.product.name} was added to your catalogue.`); await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Could not save product."); }
    finally { setSaving(false); }
  }

  async function toggleProduct(product: Product) {
    setError(""); setNotice("");
    try {
      const response = await fetch("/api/catalog", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenantId, productId: product.id, name: product.name, description: product.description, brand: product.brand, categoryId: product.category_id, isActive: !product.is_active }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update product.");
      setNotice(product.is_active ? "Product archived." : "Product restored."); await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Could not update product."); }
  }

  const updateForm = (key: keyof typeof initialForm, value: string | boolean) => setForm((current) => ({ ...current, [key]: value }));

  return (
    <main className="min-h-screen bg-[#f4f7fc]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
          <Link href="/dashboard" className="flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-blue-700"><ArrowLeft size={17}/> Businesses</Link>
          <div className="text-sm font-black tracking-tight text-[#101d3a]">ETHAN <span className="text-[#2455d6]">STOCK</span></div>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-5 py-9 lg:px-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.18em] text-blue-700">Catalogue management</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight text-[#101d3a] sm:text-4xl">Products & categories</h1>
            <p className="mt-2 text-slate-500">{catalog?.tenant.name || "Your business"} · Manage products, units, barcodes and pricing.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => { setShowCategoryForm(!showCategoryForm); setShowProductForm(false); }} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 hover:border-blue-300"><Tags size={17}/> Add category</button>
            <button onClick={() => { setShowProductForm(!showProductForm); setShowCategoryForm(false); }} className="inline-flex items-center gap-2 rounded-xl bg-[#2455d6] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-900/10 hover:bg-blue-800"><CirclePlus size={18}/> Add product</button>
          </div>
        </div>

        {notice && <p role="status" className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">{notice}</p>}
        {error && <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}

        {showCategoryForm && <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between"><div><h2 className="text-lg font-extrabold">New product category</h2><p className="mt-1 text-sm text-slate-500">Organise products into departments or product groups.</p></div><button onClick={() => setShowCategoryForm(false)} aria-label="Close category form"><X size={19}/></button></div>
          <form onSubmit={createCategory} className="grid gap-4 sm:grid-cols-[1fr_1.5fr_auto] sm:items-end">
            <label className="text-sm font-semibold text-slate-700">Category name *<input required minLength={2} maxLength={100} value={categoryName} onChange={e=>setCategoryName(e.target.value)} placeholder="e.g. Beverages" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"/></label>
            <label className="text-sm font-semibold text-slate-700">Description<input maxLength={500} value={categoryDescription} onChange={e=>setCategoryDescription(e.target.value)} placeholder="Optional description" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"/></label>
            <button disabled={saving} className="rounded-xl bg-[#101d3a] px-5 py-3 font-bold text-white disabled:opacity-60">{saving ? "Saving…" : "Save category"}</button>
          </form>
        </section>}

        {showProductForm && <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex items-start justify-between"><div><h2 className="text-xl font-extrabold text-[#101d3a]">Add a new product</h2><p className="mt-1 text-sm text-slate-500">Set up the product identity, unit, barcode and selling prices.</p></div><button onClick={() => setShowProductForm(false)} aria-label="Close product form" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={19}/></button></div>
          <form onSubmit={createProduct} className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-sm font-semibold text-slate-700 lg:col-span-2">Product name *<input required minLength={2} maxLength={160} value={form.name} onChange={e=>updateForm("name",e.target.value)} placeholder="e.g. Premium long-grain rice 5kg" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"/></label>
            <label className="text-sm font-semibold text-slate-700">SKU / Product code *<input required maxLength={60} value={form.sku} onChange={e=>updateForm("sku",e.target.value.toUpperCase())} placeholder="RICE-5KG-001" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 uppercase outline-none focus:border-blue-500"/></label>
            <label className="text-sm font-semibold text-slate-700">Category<select value={form.categoryId} onChange={e=>updateForm("categoryId",e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-blue-500"><option value="">Uncategorised</option>{catalog?.categories.map(category=><option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
            <label className="text-sm font-semibold text-slate-700">Product type<select value={form.productType} onChange={e=>{updateForm("productType",e.target.value);if(e.target.value!=="stock")updateForm("trackInventory",false);}} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-blue-500"><option value="stock">Stock item</option><option value="service">Service</option><option value="bundle">Bundle</option></select></label>
            <label className="text-sm font-semibold text-slate-700">Brand<input maxLength={100} value={form.brand} onChange={e=>updateForm("brand",e.target.value)} placeholder="Brand name" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"/></label>
            <label className="text-sm font-semibold text-slate-700 sm:col-span-2 lg:col-span-3">Description<textarea maxLength={2000} rows={2} value={form.description} onChange={e=>updateForm("description",e.target.value)} placeholder="Product details, size, colour, specification…" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"/></label>

            <div className="sm:col-span-2 lg:col-span-3"><h3 className="flex items-center gap-2 text-sm font-extrabold text-[#101d3a]"><Package size={17}/> Unit & barcode</h3></div>
            <label className="text-sm font-semibold text-slate-700">Base unit name<input required maxLength={40} value={form.unitName} onChange={e=>updateForm("unitName",e.target.value)} placeholder="Piece, Kilogram, Litre…" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"/></label>
            <label className="text-sm font-semibold text-slate-700">Unit code<input required maxLength={12} value={form.unitCode} onChange={e=>updateForm("unitCode",e.target.value.toUpperCase())} placeholder="PCS, KG, LTR" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 uppercase outline-none focus:border-blue-500"/></label>
            <label className="text-sm font-semibold text-slate-700">Barcode (optional)<div className="relative mt-2"><Barcode size={17} className="absolute left-3 top-3.5 text-slate-400"/><input maxLength={80} value={form.barcode} onChange={e=>updateForm("barcode",e.target.value)} placeholder="Scan or enter barcode" className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 outline-none focus:border-blue-500"/></div></label>

            <div className="sm:col-span-2 lg:col-span-3"><h3 className="flex items-center gap-2 text-sm font-extrabold text-[#101d3a]"><Layers3 size={17}/> Pricing & stock controls <span className="text-xs font-normal text-slate-400">({catalog?.tenant.base_currency || "NGN"})</span></h3></div>
            <label className="text-sm font-semibold text-slate-700">Retail selling price *<input required inputMode="decimal" value={form.retailPrice} onChange={e=>updateForm("retailPrice",e.target.value)} placeholder="0.00" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"/></label>
            <label className="text-sm font-semibold text-slate-700">Cost price<input inputMode="decimal" value={form.costPrice} onChange={e=>updateForm("costPrice",e.target.value)} placeholder="Optional" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"/></label>
            <label className="text-sm font-semibold text-slate-700">Wholesale price<input inputMode="decimal" value={form.wholesalePrice} onChange={e=>updateForm("wholesalePrice",e.target.value)} placeholder="Optional" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"/></label>
            <label className="text-sm font-semibold text-slate-700">Low-stock / reorder level<input inputMode="decimal" value={form.reorderLevel} onChange={e=>updateForm("reorderLevel",e.target.value)} placeholder="0" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"/></label>
            <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 text-sm font-semibold text-slate-700"><input type="checkbox" checked={form.trackInventory} disabled={form.productType!=="stock"} onChange={e=>updateForm("trackInventory",e.target.checked)} className="h-4 w-4 accent-blue-700"/> Track inventory quantity</label>
            <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 text-sm font-semibold text-slate-700"><input type="checkbox" checked={form.allowFractionalQuantity} onChange={e=>updateForm("allowFractionalQuantity",e.target.checked)} className="h-4 w-4 accent-blue-700"/> Allow fractional quantities</label>
            <div className="flex flex-col-reverse gap-3 pt-2 sm:col-span-2 lg:col-span-3 sm:flex-row sm:justify-end">
              <button type="button" onClick={()=>setShowProductForm(false)} className="rounded-xl border border-slate-200 px-6 py-3 font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>
              <button disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2455d6] px-7 py-3 font-bold text-white hover:bg-blue-800 disabled:opacity-60">{saving?<LoaderCircle size={18} className="animate-spin"/>:<Check size={18}/>}Save product</button>
            </div>
          </form>
        </section>}

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-bold uppercase tracking-wider text-slate-400">Total products</p><p className="mt-2 text-3xl font-black text-[#101d3a]">{catalog?.products.length ?? "—"}</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-bold uppercase tracking-wider text-slate-400">Categories</p><p className="mt-2 text-3xl font-black text-[#101d3a]">{catalog?.categories.length ?? "—"}</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-bold uppercase tracking-wider text-slate-400">Active products</p><p className="mt-2 text-3xl font-black text-[#101d3a]">{catalog?.products.filter(p=>p.is_active).length ?? "—"}</p></div>
        </div>

        <section className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div><h2 className="text-lg font-extrabold text-[#101d3a]">Product catalogue</h2><p className="mt-1 text-sm text-slate-500">Search by product, SKU, barcode, brand or category.</p></div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative"><Search size={17} className="absolute left-3 top-3.5 text-slate-400"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search products…" className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-500 sm:w-64"/></div>
              <div className="relative"><select value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)} className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-3 pl-4 pr-9 text-sm outline-none focus:border-blue-500 sm:w-48"><option value="all">All categories</option>{catalog?.categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select><ChevronDown size={15} className="pointer-events-none absolute right-3 top-3.5 text-slate-400"/></div>
            </div>
          </div>
          {loading ? <div className="flex items-center gap-3 p-10 text-sm text-slate-500"><LoaderCircle className="animate-spin" size={18}/> Loading products…</div> : filteredProducts.length ? <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500"><tr><th className="px-5 py-4">Product</th><th className="px-5 py-4">SKU / Barcode</th><th className="px-5 py-4">Category</th><th className="px-5 py-4">Unit</th><th className="px-5 py-4">Retail price</th><th className="px-5 py-4">Status</th><th className="px-5 py-4">Action</th></tr></thead><tbody className="divide-y divide-slate-100">{filteredProducts.map(product=><tr key={product.id} className="hover:bg-slate-50/70"><td className="px-5 py-4"><p className="font-bold text-[#101d3a]">{product.name}</p><p className="mt-1 text-xs text-slate-400">{product.brand || product.product_type}</p></td><td className="px-5 py-4"><p className="font-semibold text-slate-700">{product.sku}</p><p className="mt-1 text-xs text-slate-400">{product.barcode || "No barcode"}</p></td><td className="px-5 py-4 text-slate-600">{product.category_name || "Uncategorised"}</td><td className="px-5 py-4 text-slate-600">{product.base_unit || "—"}</td><td className="px-5 py-4 font-bold text-[#101d3a]">{money(product.retail_price,catalog?.tenant.base_currency || "NGN")}</td><td className="px-5 py-4"><span className={`rounded-full px-3 py-1 text-xs font-bold ${product.is_active?"bg-emerald-50 text-emerald-700":"bg-slate-100 text-slate-500"}`}>{product.is_active?"Active":"Archived"}</span></td><td className="px-5 py-4"><button onClick={()=>void toggleProduct(product)} className="font-bold text-blue-700 hover:underline">{product.is_active?"Archive":"Restore"}</button></td></tr>)}</tbody></table></div> : <div className="px-6 py-14 text-center"><span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><Boxes size={23}/></span><h3 className="mt-4 font-extrabold text-[#101d3a]">{search || categoryFilter!=="all"?"No matching products":"Your catalogue is ready"}</h3><p className="mx-auto mt-2 max-w-md text-sm text-slate-500">{search || categoryFilter!=="all"?"Try a different search or category.":"Add your first product to begin building your inventory catalogue."}</p>{!search && categoryFilter==="all" && <button onClick={()=>setShowProductForm(true)} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#2455d6] px-5 py-3 text-sm font-bold text-white"><Plus size={17}/> Add first product</button>}</div>}
          <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400">Showing {filteredProducts.length} of {catalog?.products.length ?? 0} products · Maximum 500 displayed per business</div>
        </section>
      </div>
    </main>
  );
}
