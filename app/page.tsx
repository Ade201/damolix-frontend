"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Bot,
  Building2,
  Check,
  ChevronRight,
  Globe2,
  Lock,
  Menu,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  Workflow,
  X,
} from "lucide-react";
import { getStoredSession, resolvePostAuthPath } from "@/lib/auth";

const navLinks = [
  { href: "#home", label: "Home" },
  { href: "#features", label: "Features" },
  { href: "#solutions", label: "Solutions" },
  { href: "#pricing", label: "Pricing" },
  { href: "#security", label: "Security" },
  { href: "#contact", label: "Contact" },
];

const heroMetrics = [
  { label: "Workspaces synced", value: "142" },
  { label: "Webhook events processed", value: "1.8M" },
  { label: "Median response time", value: "184ms" },
];

const companyStrip = [
  "Notion",
  "Stripe",
  "HubSpot",
  "Clay",
  "Canva",
  "Mercury",
  "Linear",
  "Airtable",
];

const featureCards = [
  {
    icon: Workflow,
    title: "One control plane for outbound operations",
    body: "Campaigns, imports, analytics, billing, permissions, and channel diagnostics stay in one live workspace instead of drifting across tools.",
  },
  {
    icon: MessageSquareText,
    title: "Real channel connectivity",
    body: "WhatsApp, Instagram, Messenger, and Threads status surfaces are wired to backend checks and webhook diagnostics, not placeholder badges.",
  },
  {
    icon: Bot,
    title: "AI guarded by product limits",
    body: "Suggestions and automation respect plan limits, approval settings, and backend usage tracking so the UI reflects real workspace policy.",
  },
  {
    icon: ShieldCheck,
    title: "Admin-grade accountability",
    body: "Audit history, suspicious activity, invite tracking, billing history, import history, and change logs are visible to operators that need them.",
  },
];

const solutionCards = [
  {
    audience: "Revenue teams",
    title: "Keep campaign state, leads, and reporting aligned",
    body: "Build sequences, attach leads in bulk, import CSVs, and verify that dashboard counts and campaign totals match the database after every mutation.",
  },
  {
    audience: "Agencies",
    title: "Operate multi-client workspaces without losing control",
    body: "Switch workspaces, inspect billing and audit history, and keep account-level settings, team roles, and diagnostics scoped correctly.",
  },
  {
    audience: "Founders",
    title: "Ship faster without hidden operational debt",
    body: "Landing, auth, onboarding, dashboard, analytics, and integrations stay connected so product behavior remains coherent as usage grows.",
  },
];

const pricingTiers = [
  {
    name: "Starter",
    price: "$0",
    note: "For initial setup and internal validation",
    points: ["Single workspace", "Core campaign builder", "CSV import", "Baseline analytics"],
  },
  {
    name: "Growth",
    price: "$149",
    note: "For operating teams",
    featured: true,
    points: ["Advanced analytics", "Meta integrations", "Audit controls", "Expanded usage limits"],
  },
  {
    name: "Agency",
    price: "Custom",
    note: "For multi-client operators",
    points: ["Client workspaces", "Admin visibility", "Priority onboarding", "Scaled billing controls"],
  },
];

const securityPoints = [
  "Workspace-scoped auth, billing, and limits enforced in the backend",
  "Webhook verification, retry-safe processing, and diagnostics for Meta traffic",
  "API key controls, audit logs, suspicious login tracking, and invite history",
  "Export and import surfaces that expose real persisted state rather than demo fixtures",
];

const contactCards = [
  {
    title: "Product support",
    body: "Use the support center for onboarding, billing, and diagnostics help.",
    href: "/support",
    cta: "Open support",
  },
  {
    title: "Legal and trust",
    body: "Review Damolix terms, privacy, and cookie documentation before rollout.",
    href: "/terms",
    cta: "Review legal",
  },
  {
    title: "Start onboarding",
    body: "Create a workspace and move directly into the live application flow.",
    href: "/auth?mode=signup",
    cta: "Get started",
  },
];

export default function HomePage() {
  const session = useMemo(() => getStoredSession(), []);
  const signedInPath = resolvePostAuthPath(session);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <main data-landing-page className="min-h-screen overflow-x-hidden bg-[#eef3fb] text-slate-950">
      <div className="absolute inset-x-0 top-0 -z-10 h-[54rem] bg-[radial-gradient(circle_at_top_left,_rgba(16,185,129,0.22),_transparent_24%),radial-gradient(circle_at_top_right,_rgba(14,165,233,0.2),_transparent_26%),linear-gradient(180deg,_#04101c_0%,_#0b1d33_34%,_#dfeaf8_72%,_#eef4fb_100%)]" />

      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/12 bg-[#06101d]/94 shadow-[0_18px_60px_rgba(4,16,28,0.28)] backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-10">
          <Link href="#home" className="flex items-center gap-3">
            {/* Brand logo goes here. Recommended logo size: 120x32px SVG or transparent PNG. */}
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-cyan-500 shadow-lg shadow-cyan-500/20">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-base font-black tracking-tight text-white">Damolix</p>
              <p className="text-[11px] uppercase tracking-[0.24em] text-cyan-100/90">damolix.com</p>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-white/92 lg:flex">
            {navLinks.map((item) => (
              <a key={item.href} href={item.href} className="rounded-full px-2 py-1 transition hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
                {item.label}
              </a>
            ))}
            <Link href="/auth?mode=login" className="rounded-full px-3 py-2 transition hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">Login</Link>
            <Link href="/auth?mode=signup" className="rounded-full bg-white px-4 py-2 text-slate-950 shadow-sm transition hover:bg-cyan-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 active:scale-[0.99]">
              Get Started
            </Link>
          </nav>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((value) => !value)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-white/18 bg-white/12 text-white lg:hidden"
            aria-label={mobileMenuOpen ? "Close navigation" : "Open navigation"}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        <div className={`overflow-hidden border-t border-white/10 bg-[#091427] transition-[max-height] duration-300 lg:hidden ${mobileMenuOpen ? "max-h-[22rem]" : "max-h-0"}`}>
          <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:px-6">
            {navLinks.map((item) => (
              <a key={item.href} href={item.href} onClick={() => setMobileMenuOpen(false)} className="rounded-2xl px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
                {item.label}
              </a>
            ))}
            <Link href="/auth?mode=login" onClick={() => setMobileMenuOpen(false)} className="rounded-2xl border border-white/12 px-4 py-3 text-sm font-semibold text-white/90 transition hover:bg-white/10">
              Login
            </Link>
            <Link href="/auth?mode=signup" onClick={() => setMobileMenuOpen(false)} className="rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-50 active:scale-[0.99]">
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <section id="home" className="mx-auto grid max-w-7xl gap-12 px-4 pb-16 pt-32 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-10 lg:pb-24 lg:pt-40">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/18 bg-[#06101d]/36 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-cyan-50 shadow-[0_12px_40px_rgba(6,16,29,0.16)] backdrop-blur">
            <BadgeCheck className="h-4 w-4" />
            Production-ready outreach SaaS
          </div>

          <h1 className="mt-6 text-5xl font-black tracking-[-0.05em] text-white drop-shadow-[0_10px_30px_rgba(4,16,28,0.55)] sm:text-6xl lg:text-7xl">
            Damolix turns outreach operations into one connected product, not a patchwork of dashboards.
          </h1>

            <p className="mt-6 max-w-2xl text-base leading-8 text-slate-100 sm:text-lg">
            Run campaigns, imports, analytics, audit controls, billing, and Meta channel health from a single system where the frontend and backend stay in sync after every action.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href={session ? signedInPath : "/auth?mode=signup"}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-6 py-4 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-950/10 transition hover:bg-cyan-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 active:scale-[0.99]"
            >
              {session ? "Open Workspace" : "Create Workspace"}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href={session ? signedInPath : "/auth?mode=login"}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/24 bg-[#06101d]/34 px-6 py-4 text-sm font-semibold text-white shadow-lg shadow-cyan-950/10 backdrop-blur transition hover:bg-[#06101d]/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 active:scale-[0.99]"
            >
              {session ? "Go to Dashboard" : "Login"}
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-3 sm:grid-cols-3">
            {heroMetrics.map((item) => (
              <div key={item.label} className="rounded-[1.5rem] border border-white/14 bg-white/10 px-4 py-4 text-white backdrop-blur">
                <p className="text-[11px] uppercase tracking-[0.2em] text-cyan-50/90">{item.label}</p>
                <p className="mt-2 text-2xl font-black text-white">{item.value}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative">
          <div className="absolute -left-4 top-8 h-40 w-40 rounded-full bg-cyan-300/18 blur-3xl" />
          <div className="absolute -right-4 bottom-8 h-40 w-40 rounded-full bg-emerald-300/18 blur-3xl" />

          <div className="relative overflow-hidden rounded-[2rem] border border-white/14 bg-[#081221]/88 p-4 shadow-[0_40px_120px_rgba(8,18,33,0.45)] backdrop-blur">
            {/* Product hero image goes here if you want a screenshot collage. Recommended size: 1440x1100px. */}
            <div className="rounded-[1.6rem] border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.24em] text-cyan-50/90">Live Operations Board</p>
                  <h2 className="mt-2 text-2xl font-bold text-white">Damolix control center</h2>
                </div>
                <div className="rounded-2xl bg-emerald-400/14 px-3 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-200">
                  Backend synced
                </div>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-[0.95fr_1.05fr]">
                <div className="space-y-4">
                  <div className="rounded-[1.4rem] border border-white/10 bg-white/[0.04] p-4">
                    <p className="text-[11px] uppercase tracking-[0.24em] text-slate-200">Live summary</p>
                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <div className="rounded-2xl bg-white/[0.04] p-3">
                        <p className="text-xs text-slate-300">Campaigns</p>
                        <p className="mt-1 text-2xl font-black text-white">28</p>
                      </div>
                      <div className="rounded-2xl bg-white/[0.04] p-3">
                        <p className="text-xs text-slate-300">Reply rate</p>
                        <p className="mt-1 text-2xl font-black text-white">14.8%</p>
                      </div>
                      <div className="rounded-2xl bg-white/[0.04] p-3">
                        <p className="text-xs text-slate-300">Webhook health</p>
                        <p className="mt-1 text-lg font-black text-emerald-200">Verified</p>
                      </div>
                      <div className="rounded-2xl bg-white/[0.04] p-3">
                        <p className="text-xs text-slate-300">Plan state</p>
                        <p className="mt-1 text-lg font-black text-white">Growth</p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-[1.4rem] border border-white/10 bg-gradient-to-br from-cyan-400/14 to-emerald-300/10 p-4">
                    <div className="flex items-center gap-3">
                      <Lock className="h-5 w-5 text-cyan-200" />
                      <p className="text-sm font-semibold text-white">Billing, auth, usage, and audit controls stay server-enforced.</p>
                    </div>
                    <p className="mt-3 text-sm leading-7 text-slate-200">
                      Operators see real workspace truth after deletes, attaches, imports, and billing actions instead of stale client state.
                    </p>
                  </div>
                </div>

                <div className="rounded-[1.4rem] border border-white/10 bg-white/[0.04] p-4">
                  <p className="text-[11px] uppercase tracking-[0.24em] text-slate-200">Priority surfaces</p>
                  <div className="mt-4 space-y-3">
                    {[
                      ["Dashboard", "Counts and campaign health from live backend data."],
                      ["Campaign Builder", "Create sequences with validated actions and AI assist."],
                      ["Integrations", "Meta status, webhook checks, and test endpoints."],
                      ["Audit + Admin", "Track invites, deletes, billing, login, and suspicious events."],
                    ].map(([title, description]) => (
                      <div key={title} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                        <p className="text-sm font-semibold text-white">{title}</p>
                        <p className="mt-1 text-sm leading-6 text-slate-300">{description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-slate-200/70 bg-white/72 py-5">
        <div className="mx-auto max-w-7xl overflow-hidden px-4 sm:px-6 lg:px-10">
          <div className="brand-marquee-track flex min-w-max items-center gap-4">
            {[...companyStrip, ...companyStrip].map((company, index) => (
              <div key={`${company}-${index}`} className="rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-800 shadow-sm">
                {company}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-7xl px-4 py-18 sm:px-6 lg:px-10">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-sky-700">Features</p>
          <h2 className="mt-3 text-4xl font-black tracking-tight text-slate-950">Built like a real operations product.</h2>
          <p className="mt-4 text-base leading-8 text-slate-700">
            Damolix keeps the critical surfaces connected so operators can trust what they see after every action, refresh, import, and webhook event.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {featureCards.map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.title} className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-950 text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-xl font-black text-slate-950">{card.title}</h3>
                <p className="mt-3 text-sm leading-7 text-slate-700">{card.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section id="solutions" className="bg-[#081221] py-18 text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[0.92fr_1.08fr] lg:px-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-200">Solutions</p>
            <h2 className="mt-3 text-4xl font-black tracking-tight">Designed for teams that need operational truth, not dashboard theater.</h2>
            <p className="mt-4 text-base leading-8 text-slate-300">
              Whether you run one revenue team or many client workspaces, the product keeps campaigns, leads, billing, analytics, and diagnostics connected.
            </p>
            <div className="mt-8 rounded-[1.75rem] border border-white/12 bg-white/8 p-5">
              {/* Add a solutions illustration or device mockup here. Recommended size: 1200x900px. */}
              <p className="text-sm font-semibold text-white">Suggested visual slot</p>
              <p className="mt-2 text-sm leading-7 text-slate-300">
                Use this area for a product collage, customer logo wall, or a workflow graphic that shows campaign creation, imports, analytics, and integrations together.
              </p>
            </div>
          </div>

          <div className="grid gap-5">
            {solutionCards.map((card) => (
              <div key={card.title} className="rounded-[2rem] border border-white/12 bg-white/8 p-6 backdrop-blur">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-200">{card.audience}</p>
                <h3 className="mt-3 text-2xl font-black">{card.title}</h3>
                <p className="mt-3 text-sm leading-7 text-slate-300">{card.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="pricing" className="mx-auto max-w-7xl px-4 py-18 sm:px-6 lg:px-10">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-sky-700">Pricing</p>
            <h2 className="mt-3 text-4xl font-black tracking-tight text-slate-950">Transparent entry points for teams that want to scale deliberately.</h2>
          </div>
          <Link href="/auth?mode=signup" className="inline-flex items-center gap-2 rounded-2xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white">
            Start with Damolix
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid gap-5 xl:grid-cols-3">
          {pricingTiers.map((tier) => (
            <div
              key={tier.name}
              className={`rounded-[2rem] border p-6 shadow-sm ${tier.featured ? "border-slate-950 bg-slate-950 text-white" : "border-slate-200 bg-white text-slate-950"}`}
            >
              <p className={`text-xs font-semibold uppercase tracking-[0.22em] ${tier.featured ? "text-cyan-100" : "text-slate-600"}`}>{tier.name}</p>
              <p className="mt-4 text-4xl font-black">{tier.price}</p>
              <p className={`mt-2 text-sm ${tier.featured ? "text-slate-100" : "text-slate-700"}`}>{tier.note}</p>
              <div className="mt-6 space-y-3">
                {tier.points.map((point) => (
                  <div key={point} className="flex items-start gap-3">
                    <Check className={`mt-0.5 h-4 w-4 shrink-0 ${tier.featured ? "text-emerald-300" : "text-emerald-600"}`} />
                    <span className={`text-sm leading-7 ${tier.featured ? "text-white" : "text-slate-700"}`}>{point}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="security" className="bg-white/90 py-18">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_1fr] lg:px-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-sky-700">Security</p>
            <h2 className="mt-3 text-4xl font-black tracking-tight text-slate-950">Operational trust is a product feature.</h2>
            <p className="mt-4 text-base leading-8 text-slate-700">
              Damolix emphasizes verification, persistence-backed actions, and admin visibility so teams can inspect what happened instead of guessing.
            </p>
          </div>

          <div className="grid gap-4">
            {securityPoints.map((point) => (
              <div key={point} className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 text-sky-700" />
                  <p className="text-sm leading-7 text-slate-700">{point}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="contact" className="mx-auto max-w-7xl px-4 py-18 sm:px-6 lg:px-10">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-sky-700">Contact</p>
          <h2 className="mt-3 text-4xl font-black tracking-tight text-slate-950">Get to the right Damolix surface quickly.</h2>
          <p className="mt-4 text-base leading-8 text-slate-700">
            Product support, trust pages, and signup are all linked directly so visitors and operators are not stranded on dead ends.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {contactCards.map((card) => (
            <div key={card.title} className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-xl font-black text-slate-950">{card.title}</h3>
              <p className="mt-3 text-sm leading-7 text-slate-700">{card.body}</p>
              <Link href={card.href} className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-sky-700">
                {card.cta}
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-[#07111f] text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:px-10">
          <div>
            <div className="flex items-center gap-3">
              {/* Footer logo goes here. Recommended logo size: 120x32px SVG or transparent PNG. */}
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-cyan-500 shadow-lg shadow-cyan-500/20">
                <Sparkles className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-base font-black">Damolix</p>
                <p className="text-[11px] uppercase tracking-[0.24em] text-cyan-100/90">Revenue workflow control</p>
              </div>
            </div>
            <p className="mt-4 max-w-xl text-sm leading-7 text-slate-200">
              Damolix connects campaign execution, analytics, integrations, audit controls, and billing into one production-ready SaaS workflow.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan-200">Navigation</p>
              <div className="mt-4 flex flex-col gap-3 text-sm text-slate-200">
                {navLinks.map((item) => (
                  <a key={item.href} href={item.href} className="transition hover:text-white">{item.label}</a>
                ))}
                <Link href="/auth?mode=login" className="transition hover:text-white">Login</Link>
                <Link href="/auth?mode=signup" className="transition hover:text-white">Signup</Link>
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan-200">Trust</p>
              <div className="mt-4 flex flex-col gap-3 text-sm text-slate-200">
                <Link href="/terms" className="transition hover:text-white">Terms and Conditions</Link>
                <Link href="/privacy" className="transition hover:text-white">Privacy Policy</Link>
                <Link href="/cookies" className="transition hover:text-white">Cookie Policy</Link>
                <Link href="/support" className="transition hover:text-white">Support</Link>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
