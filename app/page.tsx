"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Bot,
  ChevronDown,
  ChevronRight,
  Globe2,
  Menu,
  Orbit,
  ShieldCheck,
  Sparkles,
  Workflow,
  X,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import { LEGAL_EMAIL, LEGAL_MAILTO, SUPPORT_EMAIL, SUPPORT_MAILTO, SYSTEM_EMAIL } from "@/lib/company";
import { getStoredSession, resolvePostAuthPath } from "@/lib/auth";

const navLinks = [
  { href: "#platform", label: "Platform" },
  { href: "#proof", label: "Proof" },
  { href: "#pricing", label: "Pricing" },
  { href: "#faq", label: "FAQ" },
  { href: "#contact", label: "Contact" },
];

const marqueeBrands = [
  "Stripe",
  "HubSpot",
  "Canva",
  "Linear",
  "Mercury",
  "Notion",
  "Airtable",
  "Clay",
  "Loom",
  "Retool",
];

const heroMetrics = [
  { label: "Pipeline signal captured", value: "4.8M" },
  { label: "Median action latency", value: "184ms" },
  { label: "Workspace sync confidence", value: "99.97%" },
];

const capabilityCards = [
  {
    icon: Workflow,
    title: "Revenue workflows that stay operationally coherent",
    body: "Campaign building, imports, analytics, billing, permissions, and channel diagnostics all resolve against backend truth instead of drifting out of sync.",
  },
  {
    icon: Bot,
    title: "AI that respects product controls",
    body: "Suggestions, openers, and campaign assistance follow workspace limits, approval settings, and audit visibility so operators can trust the system.",
  },
  {
    icon: ShieldCheck,
    title: "Enterprise-grade admin visibility",
    body: "Admins can see users, plans, billing country and currency, verification status, signups, support load, workspaces, and platform analytics in one place.",
  },
];

const storyRows = [
  {
    title: "Launch and govern outreach from one command layer",
    copy: "Damolix replaces fragmented workflow tooling with a unified revenue operating system built for campaign operators, agency teams, and platform admins.",
  },
  {
    title: "Move faster without sacrificing trust",
    copy: "Auth, onboarding, billing, integrations, diagnostics, analytics, and admin surfaces now feel like one premium product instead of a stitched template.",
  },
  {
    title: "Give every team a clearer control center",
    copy: "Leadership sees commercial health, operators see execution detail, and admins see risk, access, and user movement without leaving the product.",
  },
];

const pricingTiers = [
  {
    name: "Starter",
    price: "$0",
    summary: "For setup, evaluation, and internal alignment.",
    points: [
      "1 workspace",
      "Core campaign builder",
      "CSV import",
      "Auth, onboarding, and analytics foundation",
    ],
  },
  {
    name: "Growth",
    price: "$49",
    summary: "For operating revenue teams with real process rigor.",
    featured: true,
    points: [
      "Advanced analytics",
      "Integrations + diagnostics",
      "Audit controls",
      "Priority support and deeper limits",
    ],
  },
  {
    name: "Agency",
    price: "Custom",
    summary: "For multi-client operators and platform owners.",
    points: [
      "Multi-workspace operations",
      "Admin command center",
      "Client visibility",
      "Custom rollout and commercial support",
    ],
  },
];

const faqItems = [
  {
    question: "What is Damolix built for?",
    answer:
      "Damolix is a revenue operations product for teams that need campaigns, lead workflows, integrations, billing, analytics, onboarding, and admin visibility to feel like one coherent system.",
  },
  {
    question: "Does it support platform-level administration?",
    answer:
      "Yes. Platform admins can access admin-only overview, user, and activity routes with RBAC protection on both backend and frontend.",
  },
  {
    question: "How does verification and password recovery behave?",
    answer:
      "Verification is single-method at a time and never exposes codes in the UI. Recovery and provider availability are surfaced truthfully based on live backend capability.",
  },
  {
    question: "Can agencies manage multiple workspaces?",
    answer:
      "Yes. Workspace switching, billing state, invite flow, admin metrics, and activity surfaces are wired into the product shell for multi-client use cases.",
  },
];

export default function HomePage() {
  const session = useMemo(() => getStoredSession(), []);
  const signedInPath = resolvePostAuthPath(session);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <main
      data-landing-page
      className="damolix-marketing-shell min-h-screen overflow-x-hidden text-slate-950"
    >
      <header className="fixed inset-x-0 top-0 z-50 px-0 pt-0 sm:px-6 sm:pt-4 lg:px-10">
        <div className="mx-auto flex max-w-7xl items-center justify-between rounded-b-[0] rounded-t-none border border-white/70 bg-white/76 px-4 py-3 shadow-[0_22px_60px_rgba(15,23,42,0.08)] backdrop-blur sm:rounded-[1.75rem] sm:px-5">
          <Link href="#top" className="flex items-center gap-3">
            <BrandLogo
              src="/assets/logo/damolix-logo-128.png"
              size={128}
              priority
              imageClassName="h-10 w-10 sm:h-16 sm:w-16"
              label="Damolix"
              labelClassName="text-base font-black tracking-tight text-slate-950"
              subtitle="Premium revenue operating system"
              subtitleClassName="text-[10px] uppercase tracking-[0.24em] text-slate-500"
            />
          </Link>

          <nav className="hidden items-center gap-2 lg:flex">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-full px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-white hover:text-slate-950"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-3 lg:flex">
            <Link href="/auth?mode=login" className="damolix-button-secondary">
              Log in
            </Link>
            <Link
              href={session ? signedInPath : "/auth?mode=signup"}
              className="damolix-button-primary"
            >
              {session ? "Open workspace" : "Start with Damolix"}
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((value) => !value)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-950 lg:hidden"
            aria-label={mobileMenuOpen ? "Close navigation" : "Open navigation"}
          >
            {/* DAMOLIX LOGO SLOT */}
            {/* RECOMMENDED SIZE: 96x96px simplified mobile logo mark */}
            {/* REPLACE WITH FINAL BRAND ASSET */}
            {mobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>

        <div
          className={`mx-auto mt-2 max-w-7xl overflow-hidden rounded-[1.5rem] border border-white/60 bg-white/78 shadow-[0_20px_50px_rgba(15,23,42,0.08)] backdrop-blur transition-[max-height,opacity] duration-300 lg:hidden ${mobileMenuOpen ? "max-h-[26rem] opacity-100" : "max-h-0 opacity-0"}`}
        >
          <div className="grid gap-2 p-4">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-2xl px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-100"
              >
                {item.label}
              </a>
            ))}
            <Link
              href="/auth?mode=login"
              onClick={() => setMobileMenuOpen(false)}
              className="damolix-button-secondary"
            >
              Log in
            </Link>
            <Link
              href={session ? signedInPath : "/auth?mode=signup"}
              onClick={() => setMobileMenuOpen(false)}
              className="damolix-button-primary"
            >
              {session ? "Open workspace" : "Start with Damolix"}
            </Link>
          </div>
        </div>
      </header>

      <section
        id="top"
        className="mx-auto grid max-w-7xl gap-12 px-4 pb-20 pt-32 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-10 lg:pb-28 lg:pt-40"
      >
        <div className="max-w-3xl">
          {/* <div className="mb-6">
            <BrandLogo
              src="/assets/logo/damolix-logo-256.png"
              size={256}
              priority
              imageClassName="h-16 w-16 sm:h-20 sm:w-20"
              label="Damolix"
              labelClassName="text-2xl font-black tracking-tight text-slate-950 sm:text-3xl"
              subtitle="Premium revenue operating system"
              subtitleClassName="text-xs uppercase tracking-[0.24em] text-slate-500 sm:text-[11px]"
            />
          </div> */}
          <div className="damolix-pill inline-flex">
            <BadgeCheck className="h-3.5 w-3.5" />
            Premium workflow infrastructure for modern revenue teams
          </div>
          <h1 className="mt-7 text-[clamp(2.6rem,5.6vw,5rem)] font-black tracking-[-0.055em] text-slate-950">
            One control center for campaigns, insights, trust, and growth.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-9 text-slate-600">
            Damolix unifies outreach execution, lead operations, onboarding,
            analytics, billing, diagnostics, and admin visibility into a product
            that feels investor-ready and operator-trustworthy from the first
            click.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href={session ? signedInPath : "/auth?mode=signup"}
              className="damolix-button-primary"
            >
              {session ? "Go to workspace" : "Start free trial"}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/auth?mode=login" className="damolix-button-secondary">
              Explore the live product
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {heroMetrics.map((item) => (
              <div key={item.label} className="damolix-metric-tile">
                <p className="damolix-metric-label">{item.label}</p>
                <p className="damolix-metric-value text-[2.35rem]">
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative">
          <div className="absolute -left-10 top-12 h-48 w-48 rounded-full bg-[#ffd267]/45 blur-3xl" />
          <div className="absolute -right-8 top-24 h-56 w-56 rounded-full bg-[#88a0ff]/38 blur-3xl" />
          <div className="absolute bottom-12 left-20 h-40 w-40 rounded-full bg-[#7fe6ca]/24 blur-3xl" />

          <div className="relative rounded-[2.2rem] border border-white/70 bg-white/76 p-4 shadow-[0_35px_100px_rgba(15,23,42,0.12)] backdrop-blur">
            <div className="overflow-hidden rounded-[1.8rem] border border-white/70 bg-[linear-gradient(145deg,_rgba(255,255,255,0.82),_rgba(241,245,255,0.78))] p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="damolix-eyebrow">Live command layer</p>
                  <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-950">
                    Damolix operator cockpit
                  </h2>
                  <p className="mt-3 max-w-lg text-sm leading-7 text-slate-600">
                    High-trust execution across campaigns, onboarding, workspace
                    controls, diagnostics, and admin insight.
                  </p>
                </div>
                <span className="damolix-pill-dark">Backend synced</span>
              </div>

              <div className="mt-6 grid gap-4">
                <div className="grid gap-4 md:grid-cols-[1fr_1.05fr]">
                  <div className="damolix-surface-muted">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-semibold text-slate-900">
                        Executive visibility
                      </p>
                      <Orbit className="h-4 w-4 text-[#5b7cfa]" />
                    </div>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      {[
                        ["Active campaigns", "28"],
                        ["Leads attached", "4,942"],
                        ["Trial conversions", "31%"],
                        ["Webhook confidence", "Verified"],
                      ].map(([label, value]) => (
                        <div
                          key={label}
                          className="rounded-[1.2rem] border border-white/80 bg-white/90 p-4"
                        >
                          <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
                            {label}
                          </p>
                          <p className="mt-2 text-2xl font-black text-slate-950">
                            {value}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="damolix-surface-dark">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-white/60">
                      Operational flow
                    </p>
                    <div className="mt-4 grid gap-3">
                      {[
                        [
                          "Auth and onboarding",
                          "Trustworthy verification, adaptive country and billing setup, and backend-backed progression.",
                        ],
                        [
                          "Campaign execution",
                          "Sequencing, lead attachment, AI assist, and analytics with one design language.",
                        ],
                        [
                          "Admin control center",
                          "Users, plans, billing distribution, verification status, and workspace activity.",
                        ],
                      ].map(([title, body]) => (
                        <div
                          key={title}
                          className="rounded-[1.3rem] border border-white/10 bg-white/[0.05] p-4"
                        >
                          <p className="text-sm font-semibold text-white">
                            {title}
                          </p>
                          <p className="mt-2 text-sm leading-7 text-white/70">
                            {body}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                  {capabilityCards.map((card) => {
                    const Icon = card.icon;
                    return (
                      <div
                        key={card.title}
                        className="rounded-[1.5rem] border border-white/70 bg-white/78 p-5"
                      >
                        <div className="flex h-12 w-12 items-center justify-center rounded-[18px] bg-gradient-to-br from-[#fff0bf] to-[#dce6ff] text-slate-950">
                          <Icon className="h-5 w-5" />
                        </div>
                        <h3 className="mt-4 text-lg font-bold tracking-tight text-slate-950">
                          {card.title}
                        </h3>
                        <p className="mt-3 text-sm leading-7 text-slate-600">
                          {card.body}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        id="proof"
        className="border-y border-slate-200/70 bg-white/72 py-6"
      >
        <div className="mx-auto max-w-7xl overflow-hidden px-4 sm:px-6 lg:px-10">
          <div className="brand-marquee-track flex min-w-max items-center gap-4">
            {[...marqueeBrands, ...marqueeBrands].map((brand, index) => (
              <div
                key={`${brand}-${index}`}
                className="rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-800 shadow-sm"
              >
                {brand}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="platform"
        className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-10"
      >
        <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="damolix-eyebrow">Platform narrative</p>
            <h2 className="mt-4 text-5xl font-black tracking-[-0.06em] text-slate-950">
              A stronger rhythm from first impression to daily operation.
            </h2>
          </div>
          <div className="grid gap-4">
            {storyRows.map((row, index) => (
              <div
                key={row.title}
                className={`rounded-[1.8rem] border p-6 shadow-sm ${index === 1 ? "bg-[#0f1728] text-white border-white/10" : "bg-white/78 border-white/70"}`}
              >
                <p
                  className={`text-sm font-bold tracking-tight ${index === 1 ? "text-white" : "text-slate-950"}`}
                >
                  {row.title}
                </p>
                <p
                  className={`mt-3 text-sm leading-8 ${index === 1 ? "text-white/72" : "text-slate-600"}`}
                >
                  {row.copy}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-10">
        <div className="grid gap-5 lg:grid-cols-3">
          {[
            {
              title: "Refined onboarding",
              body: "Complete country coverage, sensible billing currency adaptation, clean verification controls, and trustworthy auth UI.",
              accent: "from-[#fff0bf] to-white",
            },
            {
              title: "Premium admin visibility",
              body: "A real control-center look for metrics, signups, verification health, plans, country distribution, and support volume.",
              accent: "from-[#dce6ff] to-white",
            },
            {
              title: "Enterprise-grade product shell",
              body: "A more valuable-feeling sidebar, stronger hierarchy, better cards, richer empty states, and better table readability.",
              accent: "from-[#dffbf3] to-white",
            },
          ].map((item) => (
            <div
              key={item.title}
              className={`rounded-[2rem] border border-white/70 bg-gradient-to-br ${item.accent} p-7 shadow-[0_22px_60px_rgba(15,23,42,0.08)]`}
            >
              <h3 className="text-2xl font-black tracking-tight text-slate-950">
                {item.title}
              </h3>
              <p className="mt-4 text-sm leading-8 text-slate-600">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section id="pricing" className="bg-[#0c1322] py-20 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#ffd267]">
              Pricing
            </p>
            <h2 className="mt-4 text-5xl font-black tracking-[-0.06em]">
              Designed for teams that care how the product feels as much as what
              it does.
            </h2>
            <p className="mt-5 text-base leading-8 text-white/70">
              Choose the level of workspace sophistication you need today, then
              scale into deeper operational visibility and platform governance.
            </p>
          </div>

          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            {pricingTiers.map((tier) => (
              <div
                key={tier.name}
                className={`rounded-[2rem] border p-7 ${tier.featured ? "border-[#ffd267]/50 bg-gradient-to-br from-white to-[#fff2cb] text-slate-950" : "border-white/10 bg-white/[0.04] text-white"}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p
                      className={`text-[11px] font-semibold uppercase tracking-[0.22em] ${tier.featured ? "text-slate-500" : "text-white/55"}`}
                    >
                      {tier.name}
                    </p>
                    <p className="mt-3 text-5xl font-black tracking-[-0.06em]">
                      {tier.price}
                    </p>
                  </div>
                  {tier.featured ? (
                    <span className="damolix-pill-dark">Most popular</span>
                  ) : null}
                </div>
                <p
                  className={`mt-4 text-sm leading-8 ${tier.featured ? "text-slate-600" : "text-white/68"}`}
                >
                  {tier.summary}
                </p>
                <div className="mt-6 space-y-3">
                  {tier.points.map((point) => (
                    <div
                      key={point}
                      className={`flex items-start gap-3 rounded-2xl px-4 py-3 ${tier.featured ? "bg-white/70" : "bg-white/[0.05]"}`}
                    >
                      <BadgeCheck
                        className={`mt-0.5 h-4 w-4 shrink-0 ${tier.featured ? "text-slate-900" : "text-[#ffd267]"}`}
                      />
                      <span
                        className={`text-sm leading-7 ${tier.featured ? "text-slate-700" : "text-white/76"}`}
                      >
                        {point}
                      </span>
                    </div>
                  ))}
                </div>
                <Link
                  href="/auth?mode=signup"
                  className={`mt-7 inline-flex w-full items-center justify-center gap-2 rounded-[18px] px-5 py-4 text-sm font-semibold ${tier.featured ? "bg-slate-950 text-white" : "border border-white/14 bg-white/[0.05] text-white"}`}
                >
                  Start with {tier.name}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="faq"
        className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:px-10"
      >
        <div className="text-center">
          <p className="damolix-eyebrow justify-center">FAQ</p>
          <h2 className="mt-4 text-5xl font-black tracking-[-0.06em] text-slate-950">
            Questions teams ask before choosing an operating system.
          </h2>
        </div>

        <div className="mt-10 space-y-3">
          {faqItems.map((item, index) => {
            const open = openFaq === index;
            return (
              <div
                key={item.question}
                className="rounded-[1.6rem] border border-white/70 bg-white/78 shadow-sm"
              >
                <button
                  type="button"
                  onClick={() =>
                    setOpenFaq((current) => (current === index ? null : index))
                  }
                  className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left"
                >
                  <span className="text-lg font-semibold tracking-tight text-slate-950">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`h-5 w-5 text-slate-500 transition ${open ? "rotate-180" : ""}`}
                  />
                </button>
                {open ? (
                  <p className="px-5 pb-5 text-sm leading-8 text-slate-600">
                    {item.answer}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      <section
        id="contact"
        className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-10"
      >
        <div className="rounded-[2.4rem] border border-white/70 bg-[radial-gradient(circle_at_top_left,_rgba(255,201,94,0.34),_transparent_24%),radial-gradient(circle_at_bottom_right,_rgba(91,124,250,0.22),_transparent_28%),linear-gradient(180deg,_rgba(255,255,255,0.92),_rgba(245,247,253,0.86))] p-8 shadow-[0_32px_100px_rgba(15,23,42,0.08)] lg:p-12">
          <div className="grid gap-8 lg:grid-cols-[1fr_0.9fr]">
            <div>
              <p className="damolix-eyebrow">Ready to move</p>
              <h2 className="mt-4 text-5xl font-black tracking-[-0.06em] text-slate-950">
                Make Damolix feel like the premium operating layer your team
                expects.
              </h2>
              <p className="mt-5 max-w-2xl text-base leading-8 text-slate-600">
                Start with the live auth and onboarding flows, move into the
                product shell, and operate campaigns, analytics, billing, and
                admin visibility from one polished system.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/auth?mode=signup"
                  className="damolix-button-primary"
                >
                  Start your workspace
                </Link>
                <Link href="/support" className="damolix-button-secondary">
                  Talk to support
                </Link>
              </div>
              <div className="mt-6 flex flex-wrap gap-3 text-sm text-slate-600">
                <a
                  href={SUPPORT_MAILTO}
                  className="rounded-full border border-slate-200 bg-white/80 px-4 py-2 font-semibold text-slate-900 transition hover:bg-white"
                >
                  {SUPPORT_EMAIL}
                </a>
                <a
                  href={LEGAL_MAILTO}
                  className="rounded-full border border-slate-200 bg-white/80 px-4 py-2 font-semibold text-slate-900 transition hover:bg-white"
                >
                  {LEGAL_EMAIL}
                </a>
              </div>
              <p className="mt-3 text-sm text-slate-500">
                Automated system emails are sent from <span className="font-semibold text-slate-700">{SYSTEM_EMAIL}</span>.
              </p>
            </div>
            <div className="damolix-surface-dark">
              <div className="grid gap-4">
                {[
                  [
                    "Product",
                    "Landing, auth, onboarding, app shell, analytics, campaigns, leads, settings, and admin are all part of one coherent Damolix identity.",
                  ],
                  [
                    "Trust",
                    "No dead buttons, truthful provider states, stronger contrast, and real route wiring across the product.",
                  ],
                  [
                    "Reach",
                    "Support, legal, diagnostics, and control-center pages are visible and connected rather than hidden or treated as afterthoughts.",
                  ],
                ].map(([title, body]) => (
                  <div
                    key={title}
                    className="rounded-[1.3rem] border border-white/10 bg-white/[0.05] p-4"
                  >
                    <p className="text-sm font-semibold text-white">{title}</p>
                    <p className="mt-2 text-sm leading-7 text-white/72">
                      {body}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <footer className="mt-10 border-t border-slate-200/70 pt-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <BrandLogo
                  src="/assets/logo/damolix-logo-64.png"
                  size={64}
                  imageClassName="h-10 w-10"
                  label="Damolix"
                  labelClassName="text-3xl font-black tracking-[-0.06em] text-slate-950"
                />
                <p className="mt-2 text-sm text-slate-500">
                  Premium revenue operations software with a connected product
                  experience.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-sm font-semibold text-slate-600">
                <a
                  href={SUPPORT_MAILTO}
                  className="rounded-full px-3 py-2 hover:bg-white"
                >
                  {SUPPORT_EMAIL}
                </a>
                <a
                  href={LEGAL_MAILTO}
                  className="rounded-full px-3 py-2 hover:bg-white"
                >
                  {LEGAL_EMAIL}
                </a>
                <Link
                  href="/terms"
                  className="rounded-full px-3 py-2 hover:bg-white"
                >
                  Terms
                </Link>
                <Link
                  href="/privacy"
                  className="rounded-full px-3 py-2 hover:bg-white"
                >
                  Privacy
                </Link>
                <Link
                  href="/cookies"
                  className="rounded-full px-3 py-2 hover:bg-white"
                >
                  Cookies
                </Link>
                <Link
                  href="/support"
                  className="rounded-full px-3 py-2 hover:bg-white"
                >
                  Support
                </Link>
              </div>
            </div>
          </footer>
        </div>
      </section>
    </main>
  );
}
