"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { Boxes, Building2, CheckCircle2, ChevronRight, CirclePlus, LoaderCircle, LogOut, PackageCheck, Store } from "lucide-react";
import { authClient } from "@/lib/auth/client";

type Business = {
  id: string;
  name: string;
  base_currency: string;
  timezone: string;
  role_key: string;
  branch_count: number;
};

export default function DashboardPage() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [legalName, setLegalName] = useState("");
  const [phone, setPhone] = useState("");
  const [branchName, setBranchName] = useState("Head Office");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");

  const loadBusinesses = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/onboarding", { cache: "no-store" });
      if (response.status === 401) {
        window.location.assign("/auth/sign-in");
        return;
      }
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load workspaces.");
      setBusinesses(data.businesses || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load workspaces.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadBusinesses(); }, [loadBusinesses]);

  async function createBusiness(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessName, legalName, phone, branchName, address, city, state }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Business setup failed.");
      setMessage("Your business workspace, head office and main warehouse are ready.");
      setCreating(false);
      setBusinessName("");
      await loadBusinesses();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Business setup failed.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    await authClient.signOut();
    window.location.assign("/auth/sign-in");
  }

  return (
    <main className="min-h-screen bg-[#f4f7fc]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
          <Link href="/" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#101d3a] text-white"><Boxes size={21}/></span>
            <span className="text-lg font-black text-[#101d3a]">ETHAN <span className="text-[#2455d6]">STOCK</span></span>
          </Link>
          <button onClick={signOut} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-500 hover:bg-slate-100"><LogOut size={17}/> Sign out</button>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.18em] text-blue-700">Business workspace</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight text-[#101d3a] sm:text-4xl">Your businesses</h1>
            <p className="mt-2 text-slate-500">Create a workspace or continue into a business you already manage.</p>
          </div>
          {!creating && <button onClick={()=>{setError("");setCreating(true);}} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2455d6] px-5 py-3.5 font-bold text-white shadow-lg shadow-blue-900/10 hover:bg-blue-800"><CirclePlus size={18}/> Add a business</button>}
        </div>

        {message && <p className="mt-6 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800"><CheckCircle2 size={18}/>{message}</p>}
        {error && <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}

        {creating && (
          <section className="mt-8 max-w-3xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-7 flex items-start gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><Building2 size={22}/></span>
              <div><h2 className="text-xl font-extrabold text-[#101d3a]">Set up your business</h2><p className="mt-1 text-sm text-slate-500">Your first branch and main warehouse will be created automatically.</p></div>
            </div>
            <form onSubmit={createBusiness} className="grid gap-5 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-slate-700 sm:col-span-2">Business / trading name *
                <input required minLength={2} maxLength={120} value={businessName} onChange={e=>setBusinessName(e.target.value)} placeholder="e.g. Abayomi Stores" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"/>
              </label>
              <label className="block text-sm font-semibold text-slate-700 sm:col-span-2">Registered legal name (optional)
                <input value={legalName} onChange={e=>setLegalName(e.target.value)} placeholder="Registered company name" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"/>
              </label>
              <label className="text-sm font-semibold text-slate-700">Business phone
                <input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+234..." className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"/>
              </label>
              <label className="text-sm font-semibold text-slate-700">First branch name
                <input value={branchName} onChange={e=>setBranchName(e.target.value)} placeholder="Head Office" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"/>
              </label>
              <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Business address
                <input value={address} onChange={e=>setAddress(e.target.value)} placeholder="Street address" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"/>
              </label>
              <label className="text-sm font-semibold text-slate-700">City
                <input value={city} onChange={e=>setCity(e.target.value)} placeholder="e.g. Lagos" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"/>
              </label>
              <label className="text-sm font-semibold text-slate-700">State
                <input value={state} onChange={e=>setState(e.target.value)} placeholder="e.g. Lagos State" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"/>
              </label>
              <div className="flex flex-col-reverse gap-3 pt-2 sm:col-span-2 sm:flex-row sm:justify-end">
                <button type="button" onClick={()=>setCreating(false)} className="rounded-xl border border-slate-200 px-5 py-3 font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>
                <button disabled={busy} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2455d6] px-6 py-3 font-bold text-white hover:bg-blue-800 disabled:opacity-60">{busy&&<LoaderCircle size={18} className="animate-spin"/>}Create business workspace</button>
              </div>
            </form>
            <p className="mt-5 text-xs text-slate-400">Country: Nigeria · Currency: NGN · Time zone: Africa/Lagos</p>
          </section>
        )}

        {loading ? <div className="mt-12 flex items-center gap-3 text-sm text-slate-500"><LoaderCircle size={19} className="animate-spin"/> Loading your workspaces...</div> : businesses.length ? (
          <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {businesses.map((business)=>(
              <article key={business.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-start justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><Store size={23}/></span>
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold capitalize text-emerald-700">{business.role_key.replaceAll("_"," ")}</span>
                </div>
                <h2 className="mt-5 text-xl font-extrabold text-[#101d3a]">{business.name}</h2>
                <p className="mt-1 text-sm text-slate-500">{business.base_currency} · {business.timezone}</p>
                <p className="mt-4 text-sm text-slate-600">{business.branch_count} active branch{business.branch_count===1?"":"es"}</p>
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <Link href={"/business/" + business.id + "/products"} className="rounded-xl border border-blue-100 bg-blue-50/70 p-4 transition hover:border-blue-300 hover:bg-blue-50">
                    <Boxes size={20} className="text-blue-700"/>
                    <p className="mt-3 text-sm font-extrabold text-[#101d3a]">Products & categories</p>
                    <p className="mt-1 text-xs text-slate-500">Catalogue, SKUs, barcodes and pricing</p>
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-blue-700">Open module <ChevronRight size={14}/></span>
                  </Link>
                  <Link href={"/business/" + business.id + "/inventory"} className="rounded-xl border border-blue-100 bg-blue-50/70 p-4 transition hover:border-blue-300 hover:bg-blue-50">
                    <PackageCheck size={20} className="text-blue-700"/>
                    <p className="mt-3 text-sm font-extrabold text-[#101d3a]">Inventory management</p>
                    <p className="mt-1 text-xs text-slate-500">Stock balances, adjustments and ledger</p>
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-blue-700">Open module <ChevronRight size={14}/></span>
                  </Link>
                </div>
                <div className="mt-5 border-t border-slate-100 pt-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">More business modules</p>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
                    {["Point of sale","Purchasing & suppliers","Customers & loyalty","Branches & warehouses","Reports & analytics","Staff & permissions"].map((module) => (
                      <div key={module} className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-3 text-slate-500">
                        <span className="block font-semibold text-slate-600">{module}</span>
                        <span className="mt-1 block text-[10px] font-bold uppercase tracking-wide text-amber-700">Coming soon</span>
                      </div>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : !creating && (
          <section className="mt-12 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-700"><Building2 size={27}/></span>
            <h2 className="mt-5 text-xl font-extrabold text-[#101d3a]">No business workspace yet</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">Create your first business workspace. ETHAN STOCK will set up your head office, main warehouse and owner access.</p>
            <button onClick={()=>setCreating(true)} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#2455d6] px-5 py-3 font-bold text-white hover:bg-blue-800"><CirclePlus size={18}/> Create your first business</button>
          </section>
        )}
      </div>
    </main>
  );
}
