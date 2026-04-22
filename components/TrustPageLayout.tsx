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
    <main className="damolix-marketing-shell min-h-screen px-5 py-10 sm:px-8 lg:px-10">
      <div className="mx-auto max-w-5xl rounded-[2rem] border border-white/70 bg-white/92 p-7 shadow-[0_30px_90px_rgba(15,23,42,0.08)] lg:p-10">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="max-w-3xl">
            <p className="damolix-eyebrow">{eyebrow}</p>
            <h1 className="mt-4 text-4xl font-black tracking-[-0.05em] text-slate-950 sm:text-5xl">{title}</h1>
            <p className="mt-5 max-w-2xl text-base leading-8 text-slate-600">{description}</p>
          </div>
          <Link href="/" className="damolix-button-secondary">
            Back home
          </Link>
        </div>

        <div className="mt-8 grid gap-5">
          {children}
        </div>

        <footer className="mt-10 flex flex-wrap gap-3 border-t border-slate-200/80 pt-5 text-sm text-slate-500">
          <Link href="/terms" className="rounded-full px-3 py-2 hover:bg-white">Terms</Link>
          <Link href="/privacy" className="rounded-full px-3 py-2 hover:bg-white">Privacy</Link>
          <Link href="/cookies" className="rounded-full px-3 py-2 hover:bg-white">Cookies</Link>
          <Link href="/support" className="rounded-full px-3 py-2 hover:bg-white">Support</Link>
        </footer>
      </div>
    </main>
  );
}
