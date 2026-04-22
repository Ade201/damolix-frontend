import Link from "next/link";
import type { ReactNode } from "react";

export default function TrustPageLayout({
  eyebrow = "Legal",
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,_#f8fbff_0%,_#eef2ff_100%)] px-5 py-10 sm:px-8">
      <div className="mx-auto max-w-4xl rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-sky-700">{eyebrow}</p>
            <h1 className="mt-3 text-4xl font-black tracking-tight text-slate-950">{title}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600">{description}</p>
          </div>
          <Link href="/" className="rounded-2xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">
            Back home
          </Link>
        </div>

        <div className="mt-8 space-y-8 text-sm leading-8 text-slate-600">{children}</div>

        <footer className="mt-10 border-t border-slate-200 pt-5 text-sm text-slate-500">
          <div className="flex flex-wrap gap-4">
            <Link href="/terms" className="transition hover:text-slate-950">Terms</Link>
            <Link href="/privacy" className="transition hover:text-slate-950">Privacy</Link>
            <Link href="/cookies" className="transition hover:text-slate-950">Cookies</Link>
            <Link href="/support" className="transition hover:text-slate-950">Support</Link>
          </div>
        </footer>
      </div>
    </main>
  );
}
