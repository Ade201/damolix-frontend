"use client";

import { useEffect, useMemo, useState } from "react";
import AppShell from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import { EmptyState, PageSkeleton } from "@/components/ui/Feedback";
import { fetchJson } from "@/lib/api";

type BillingPlan = {
  code: string;
  internalCode: string;
  label: string;
  description: string;
  features: string[];
  prices: {
    usd: { monthly: number; yearly: number };
    display_currency: string;
    display: { monthly: number; yearly: number };
  };
};

type BillingPlansPayload = {
  currency: string;
  billing_country: string | null;
  current_plan: string;
  plans: BillingPlan[];
};

type BillingStatusPayload = {
  current_plan: string;
  current_plan_internal: string;
  current_plan_label: string;
  subscription_status: string;
  billing_country: string | null;
  billing_currency: string;
  renewal_date: string | null;
  trial_ends_at: string | null;
  cancel_at_period_end: boolean;
  stripe_publishable_key: string | null;
  workspace: {
    role?: string;
  } | null;
  billing: {
    amount_minor?: number;
    provider?: string;
  } | null;
};

function formatDate(value: string | null) {
  if (!value) return "Not scheduled";
  return new Date(value).toLocaleString();
}

function formatMoney(amountMinor: number, currency: string) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format((amountMinor || 0) / 100);
}

export default function BillingCenter() {
  const { showToast } = useToast();
  const [plansPayload, setPlansPayload] = useState<BillingPlansPayload | null>(null);
  const [statusPayload, setStatusPayload] = useState<BillingStatusPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [selectedPlan, setSelectedPlan] = useState("starter");
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");
  const [selectedCurrency, setSelectedCurrency] = useState("USD");

  async function loadPage() {
    setLoading(true);
    try {
      const [plans, status] = await Promise.all([
        fetchJson<BillingPlansPayload>("/billing/plans"),
        fetchJson<BillingStatusPayload>("/billing/subscription-status"),
      ]);
      setPlansPayload(plans);
      setStatusPayload(status);
      setSelectedPlan(status.current_plan || plans.current_plan || "starter");
      setSelectedCurrency(status.billing_currency || plans.currency || "USD");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPage().catch((error) =>
      showToast({
        tone: "error",
        title: "Billing load failed",
        description: error instanceof Error ? error.message : "Billing could not be loaded.",
      }),
    );
  }, [showToast]);

  const selectedPlanDefinition = useMemo(
    () => plansPayload?.plans.find((plan) => plan.code === selectedPlan) || null,
    [plansPayload, selectedPlan],
  );

  const canManageBilling = ["owner", "admin"].includes(String(statusPayload?.workspace?.role || "").toLowerCase());

  async function saveCurrency() {
    setBusyAction("currency");
    try {
      await fetchJson("/billing/currency", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currency: selectedCurrency }),
      });
      await loadPage();
      showToast({ tone: "success", title: "Billing updated", description: "Billing currency saved." });
    } finally {
      setBusyAction(null);
    }
  }

  async function openCheckout() {
    setBusyAction("checkout");
    try {
      const payload = await fetchJson<{ checkoutUrl?: string }>("/billing/checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan_code: selectedPlan,
          billing_cycle: billingCycle,
          currency: selectedCurrency,
        }),
      });
      if (payload.checkoutUrl) {
        window.location.href = payload.checkoutUrl;
        return;
      }
      await loadPage();
    } finally {
      setBusyAction(null);
    }
  }

  async function openPortal() {
    setBusyAction("portal");
    try {
      const payload = await fetchJson<{ url: string }>("/billing/customer-portal", { method: "POST" });
      window.location.href = payload.url;
    } finally {
      setBusyAction(null);
    }
  }

  if (loading) {
    return (
      <AppShell title="Billing" subtitle="Stripe-backed subscriptions, currency, and renewal controls.">
        <PageSkeleton cards={4} />
      </AppShell>
    );
  }

  if (!plansPayload || !statusPayload) {
    return (
      <AppShell title="Billing" subtitle="Stripe-backed subscriptions, currency, and renewal controls.">
        <EmptyState title="Billing unavailable" description="Damolix could not load billing plans or subscription status." />
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Billing"
      subtitle="Stripe-backed subscriptions, currency-aware pricing, renewals, and customer billing management."
      actions={
        <button
          type="button"
          onClick={() => loadPage().catch(() => null)}
          className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white"
        >
          Refresh billing
        </button>
      }
    >
      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <section className="space-y-6">
          <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black text-slate-950">Current subscription</h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Plan</p>
                <p className="mt-2 text-lg font-bold text-slate-950">{statusPayload.current_plan_label}</p>
                <p className="mt-2 text-sm text-slate-700">Billing status: {statusPayload.subscription_status}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Currency</p>
                <p className="mt-2 text-lg font-bold text-slate-950">{statusPayload.billing_currency}</p>
                <p className="mt-2 text-sm text-slate-700">Renewal: {formatDate(statusPayload.renewal_date)}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Trial</p>
                <p className="mt-2 text-lg font-bold text-slate-950">{statusPayload.trial_ends_at ? "Active" : "Not active"}</p>
                <p className="mt-2 text-sm text-slate-700">Trial ends: {formatDate(statusPayload.trial_ends_at)}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Billing portal</p>
                <p className="mt-2 text-lg font-bold text-slate-950">{statusPayload.billing?.provider === "stripe" ? "Stripe" : "Unavailable"}</p>
                <p className="mt-2 text-sm text-slate-700">{statusPayload.cancel_at_period_end ? "Cancellation is scheduled at period end." : "No cancellation is scheduled."}</p>
              </div>
            </div>
          </div>

          <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black text-slate-950">Billing controls</h2>
            <p className="mt-2 text-sm leading-7 text-slate-700">Use Stripe Checkout to move onto a new paid plan. Use the billing portal for invoices, payment methods, and subscription management.</p>
            <div className="mt-5 grid gap-3">
              <select
                className="rounded-2xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-950"
                value={selectedCurrency}
                onChange={(event) => setSelectedCurrency(event.target.value)}
                disabled={!canManageBilling}
              >
                {["USD", "EUR", "GBP", "CAD", "AUD", "INR"].map((currency) => (
                  <option key={currency} value={currency}>
                    {currency}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => saveCurrency().catch((error) => showToast({ tone: "error", title: "Currency save failed", description: error instanceof Error ? error.message : "Currency update failed." }))}
                disabled={!canManageBilling || busyAction === "currency"}
                className="rounded-2xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-900 disabled:opacity-60"
              >
                {busyAction === "currency" ? "Saving…" : "Save billing currency"}
              </button>
              <button
                type="button"
                onClick={() => openPortal().catch((error) => showToast({ tone: "error", title: "Billing portal failed", description: error instanceof Error ? error.message : "Billing portal failed to open." }))}
                disabled={!canManageBilling || busyAction === "portal"}
                className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
              >
                {busyAction === "portal" ? "Opening portal…" : "Manage billing in Stripe"}
              </button>
              {!canManageBilling ? <p className="text-sm font-medium text-slate-600">Only workspace owners and admins can change billing.</p> : null}
            </div>
          </div>
        </section>

        <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-black text-slate-950">Plans</h2>
              <p className="mt-2 text-sm leading-7 text-slate-700">Damolix keeps USD as the internal base and adjusts localized display pricing by billing currency.</p>
            </div>
            <select
              className="rounded-2xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-950"
              value={billingCycle}
              onChange={(event) => setBillingCycle(event.target.value as "monthly" | "yearly")}
              disabled={!canManageBilling}
            >
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>

          <div className="mt-6 grid gap-4">
            {plansPayload.plans.map((plan) => {
              const amountMinor = billingCycle === "yearly" ? plan.prices.display.yearly : plan.prices.display.monthly;
              const active = selectedPlan === plan.code;
              const current = statusPayload.current_plan === plan.code;
              return (
                <button
                  key={plan.code}
                  type="button"
                  onClick={() => setSelectedPlan(plan.code)}
                  className={`rounded-[1.6rem] border p-5 text-left transition ${
                    active ? "border-slate-950 bg-slate-950 text-white shadow-[0_28px_80px_rgba(15,23,42,0.16)]" : "border-slate-200 bg-slate-50 text-slate-950 hover:border-slate-300"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.2em] opacity-70">{plan.label}</p>
                      <p className="mt-2 text-2xl font-black">{formatMoney(amountMinor, selectedCurrency)}</p>
                      <p className={`mt-2 text-sm leading-7 ${active ? "text-slate-200" : "text-slate-700"}`}>{plan.description}</p>
                    </div>
                    {current ? (
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${active ? "bg-white/10 text-white" : "bg-emerald-100 text-emerald-700"}`}>
                        Current plan
                      </span>
                    ) : null}
                  </div>
                  <div className={`mt-4 grid gap-2 text-sm ${active ? "text-slate-200" : "text-slate-700"}`}>
                    {plan.features.map((feature) => (
                      <p key={feature}>{feature}</p>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => openCheckout().catch((error) => showToast({ tone: "error", title: "Checkout failed", description: error instanceof Error ? error.message : "Stripe checkout failed." }))}
              disabled={!canManageBilling || !selectedPlanDefinition || busyAction === "checkout"}
              className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
            >
              {busyAction === "checkout" ? "Opening checkout…" : statusPayload.current_plan === selectedPlan ? "Refresh current plan in checkout" : "Upgrade or change plan"}
            </button>
            <p className="self-center text-sm font-medium text-slate-700">
              {selectedPlanDefinition ? `${selectedPlanDefinition.label} billed in ${selectedCurrency}.` : "Select a plan to continue."}
            </p>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
