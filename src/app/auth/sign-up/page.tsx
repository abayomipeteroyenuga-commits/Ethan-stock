"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { Boxes, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { authClient } from "@/lib/auth/client";

export default function SignUpPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await authClient.signUp.email({ name, email, password });
      if (result.error) throw new Error(result.error.message || "Unable to create your account.");
      window.location.assign("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create your account. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f4f7fc] px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-900/5 sm:p-10">
        <Link href="/" className="mb-9 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#101d3a] text-white"><Boxes size={23}/></span>
          <span className="text-lg font-black tracking-tight text-[#101d3a]">ETHAN <span className="text-[#2455d6]">STOCK</span></span>
        </Link>
        <p className="text-xs font-bold uppercase tracking-[.18em] text-blue-700">Get started</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-[#101d3a]">Create your account</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">Set up your business workspace and take control of your stock.</p>
        <form onSubmit={submit} className="mt-8 space-y-5">
          <label className="block text-sm font-semibold text-slate-700">Your full name
            <input required minLength={2} autoComplete="name" value={name} onChange={e=>setName(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100" placeholder="Full name"/>
          </label>
          <label className="block text-sm font-semibold text-slate-700">Email address
            <input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100" placeholder="you@business.com"/>
          </label>
          <label className="block text-sm font-semibold text-slate-700">Password
            <span className="relative mt-2 block">
              <input required minLength={8} type={showPassword?"text":"password"} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} className="w-full rounded-xl border border-slate-200 px-4 py-3 pr-12 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100" placeholder="At least 8 characters"/>
              <button type="button" onClick={()=>setShowPassword(v=>!v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" aria-label="Toggle password visibility">{showPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button>
            </span>
          </label>
          {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2455d6] px-5 py-3.5 font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60">
            {busy && <LoaderCircle className="animate-spin" size={18}/>} Create account
          </button>
        </form>
        <p className="mt-7 text-center text-sm text-slate-500">Already registered? <Link className="font-bold text-blue-700 hover:underline" href="/auth/sign-in">Sign in</Link></p>
        <p className="mt-8 text-center text-xs text-slate-400">By continuing, you agree to use ETHAN STOCK responsibly.</p>
      </section>
    </main>
  );
}
