import {
  ArrowRight,
  BarChart3,
  Boxes,
  Building2,
  ClipboardList,
  CreditCard,
  PackageCheck,
  ShieldCheck,
  ShoppingBasket,
  Store,
  Users,
  Zap,
} from "lucide-react";

const features = [
  {
    icon: Boxes,
    title: "Inventory control",
    description: "Track stock levels, movements, adjustments, and product units.",
  },
  {
    icon: ShoppingBasket,
    title: "Fast point of sale",
    description: "A clear checkout experience built for busy retail counters.",
  },
  {
    icon: ClipboardList,
    title: "Purchasing & suppliers",
    description: "Manage suppliers, purchase orders, and goods received.",
  },
  {
    icon: Building2,
    title: "Branches & warehouses",
    description: "Keep every location connected to one business view.",
  },
  {
    icon: BarChart3,
    title: "Business reports",
    description: "Understand sales, stock value, margins, and business activity.",
  },
  {
    icon: ShieldCheck,
    title: "Staff permissions",
    description: "Give each team member access appropriate to their responsibility.",
  },
];

const highlights = [
  { label: "Multi-branch ready", icon: Store },
  { label: "Staff roles", icon: Users },
  { label: "Payment tracking", icon: CreditCard },
  { label: "Stock accountability", icon: PackageCheck },
];

export default function HomePage() {
  return (
    <main className="min-h-screen overflow-hidden">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 lg:px-8">
          <a href="/" className="flex items-center gap-3" aria-label="ETHAN STOCK home">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#101d3a] text-white">
              <Boxes size={23} />
            </span>
            <span>
              <span className="block text-lg font-black tracking-tight text-[#101d3a]">
                ETHAN <span className="text-[#2455d6]">STOCK</span>
              </span>
              <span className="block text-[10px] font-semibold tracking-[0.2em] text-slate-500">
                RETAIL • INVENTORY • POS
              </span>
            </span>
          </a>
          <nav className="hidden items-center gap-8 text-sm font-semibold text-slate-600 md:flex">
            <a href="#features" className="transition hover:text-blue-700">Features</a>
            <a href="#businesses" className="transition hover:text-blue-700">Who it serves</a>
            <a href="#contact" className="transition hover:text-blue-700">Contact</a>
          </nav>
          <div className="flex items-center gap-3">
            <a href="/auth/sign-in" className="rounded-xl px-4 py-3 text-sm font-bold text-[#101d3a] transition hover:bg-slate-100">
              Sign in
            </a>
            <a
              href="/auth/sign-up"
              className="rounded-xl bg-[#2455d6] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800"
            >
              Create account
            </a>
          </div>
        </div>
      </header>

      <section className="relative bg-white">
        <div className="absolute -right-28 -top-24 h-96 w-96 rounded-full bg-blue-100/70 blur-3xl" />
        <div className="absolute -bottom-24 left-0 h-80 w-80 rounded-full bg-indigo-50 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-6 py-20 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:py-28">
          <div>
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-blue-800">
              <Zap size={14} /> Smarter business operations
            </div>
            <h1 className="max-w-3xl text-5xl font-black leading-[1.05] tracking-tight text-[#101d3a] sm:text-6xl lg:text-7xl">
              Your business.
              <span className="block text-[#2455d6]">In better control.</span>
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-8 text-slate-600">
              Manage products, stock, sales, purchasing, and business locations from one connected platform. Built for the way modern businesses operate.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <a
                href="/auth/sign-up"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2455d6] px-6 py-4 font-bold text-white shadow-lg shadow-blue-900/15 transition hover:-translate-y-0.5 hover:bg-blue-800"
              >
                Create your account <ArrowRight size={18} />
              </a>
              <a
                href="/auth/sign-in"
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-4 font-bold text-[#101d3a] transition hover:border-blue-300 hover:bg-blue-50"
              >
                Sign in to your workspace
              </a>
            </div>
            <p className="mt-5 text-xs font-medium text-slate-400">
              A product by ETHAN DIGITALS
            </p>
          </div>

          <div className="relative mx-auto w-full max-w-xl">
            <div className="absolute -inset-5 rounded-[2rem] bg-gradient-to-br from-blue-100 via-indigo-50 to-white" />
            <div className="relative rounded-[1.7rem] border border-slate-200 bg-white p-5 shadow-2xl shadow-slate-900/10 sm:p-7">
              <div className="flex items-center justify-between border-b border-slate-100 pb-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">Business overview</p>
                  <h2 className="mt-1 text-xl font-extrabold text-[#101d3a]">Your dashboard</h2>
                </div>
                <span className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">Illustrative preview</span>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3">
                {[
                  ["Today’s sales", "₦0.00", "Sales summary"],
                  ["Stock items", "0", "Product catalogue"],
                  ["Low stock", "0", "Reorder attention"],
                  ["Orders", "0", "Recent activity"],
                ].map(([label, value, note]) => (
                  <div key={label} className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs font-semibold text-slate-500">{label}</p>
                    <p className="mt-2 text-2xl font-black tracking-tight text-[#101d3a]">{value}</p>
                    <p className="mt-1 text-[11px] text-slate-400">{note}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4 rounded-2xl border border-slate-100 p-5">
                <div className="flex items-center justify-between">
                  <p className="font-bold text-[#101d3a]">Stock health</p>
                  <span className="text-xs text-slate-400">Sample view</span>
                </div>
                <div className="mt-5 flex h-24 items-end gap-2">
                  {[38, 55, 44, 72, 58, 84, 66, 92, 74, 100, 79, 88].map((height, index) => (
                    <div key={index} className="flex-1 rounded-t-md bg-blue-200" style={{ height: `${height}%` }} />
                  ))}
                </div>
                <div className="mt-3 flex justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  <span>Week start</span><span>Today</span>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-3 rounded-2xl bg-[#101d3a] p-4 text-white">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10"><ShieldCheck size={20} /></span>
                <div>
                  <p className="text-sm font-bold">One connected business view</p>
                  <p className="mt-0.5 text-xs text-blue-100">Designed for clarity and accountability</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-slate-200 bg-[#f8faff]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-5 px-6 py-8 sm:grid-cols-4 lg:px-8">
          {highlights.map(({ label, icon: Icon }) => (
            <div key={label} className="flex items-center justify-center gap-3 text-sm font-bold text-slate-600">
              <Icon size={19} className="text-[#2455d6]" /> {label}
            </div>
          ))}
        </div>
      </section>

      <section id="features" className="mx-auto max-w-7xl px-6 py-20 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-[#2455d6]">Everything connected</p>
          <h2 className="mt-4 text-3xl font-black tracking-tight text-[#101d3a] sm:text-4xl">
            Run your operations with confidence.
          </h2>
          <p className="mt-4 leading-7 text-slate-600">
            The tools to organise daily business activity, improve visibility, and make better decisions.
          </p>
        </div>
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, description }) => (
            <article key={title} className="rounded-2xl border border-slate-200 bg-white p-7 transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-900/5">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-[#2455d6]">
                <Icon size={23} />
              </span>
              <h3 className="mt-5 text-lg font-extrabold text-[#101d3a]">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="businesses" className="bg-[#101d3a]">
        <div className="mx-auto grid max-w-7xl gap-10 px-6 py-20 lg:grid-cols-2 lg:items-center lg:px-8">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-blue-300">Made to scale with you</p>
            <h2 className="mt-4 text-3xl font-black tracking-tight text-white sm:text-4xl">
              From one shop to a growing retail network.
            </h2>
            <p className="mt-5 max-w-xl leading-7 text-blue-100/75">
              Start with the essentials and expand into deeper stock, staff, purchasing, and reporting workflows as your business grows.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {["Small shops", "Groceries & minimarts", "Supermarkets", "Wholesalers", "Distributors", "Retail chains"].map((item) => (
              <div key={item} className="rounded-xl border border-white/10 bg-white/5 px-4 py-5 text-sm font-bold text-white">
                {item}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="contact" className="bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-7 px-6 py-16 sm:flex-row sm:items-center lg:px-8">
          <div>
            <h2 className="text-2xl font-black text-[#101d3a]">Ready to bring your business into better control?</h2>
            <p className="mt-2 text-sm text-slate-500">Contact ETHAN DIGITALS about ETHAN STOCK early access.</p>
          </div>
          <a href="/auth/sign-up" className="rounded-xl bg-[#2455d6] px-6 py-4 text-sm font-bold text-white transition hover:bg-blue-800">
            Contact the team
          </a>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-[#f8faff]">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-7 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <p>© {new Date().getFullYear()} ETHAN STOCK. A product by ETHAN DIGITALS.</p>
          <p>KNOW YOUR STOCK. CONTROL YOUR SALES. GROW YOUR BUSINESS.</p>
        </div>
      </footer>
    </main>
  );
}
