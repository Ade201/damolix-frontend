"use client";

import { useEffect, useMemo, useState } from "react";
import AppShell from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import { EmptyState, PageSkeleton } from "@/components/ui/Feedback";
import { fetchJson } from "@/lib/api";

type BillingPlan = {
  key: string;
  code: string;
  internalCode: string;
  label: string;
  name: string;
  description: string;
  features: string[];
  country: string;
  currency: string;
  symbol: string;
  amount: number;
  formatted: string;
  billingCycles: {
    monthly: {
      amount: number;
      formatted: string;
      currency: string;
    };
    yearly: {
      amount: number;
      formatted: string;
      currency: string;
    };
  };
};

type BillingPlansPayload = {
  currency: string;
  country: string | null;
  billing_country: string | null;
  current_plan: string;
  preferred_provider?: string | null;
  providers?: PaymentProvider[];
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
  provider: string | null;
  workspace: {
    role?: string;
  } | null;
  billing: {
    amount_minor?: number;
    provider?: string;
  } | null;
};

type PaymentProvider = {
  code: string;
  label: string;
  available: boolean;
  mode: string;
  reason: string | null;
  manualApprovalRequired: boolean;
  checkoutEnabled: boolean;
  webhookEnabled: boolean;
  capabilities: string[];
  instructions: string | null;
};

type SavedPaymentMethod = {
  id: number;
  provider: string;
  type: string;
  status: string;
  label: string | null;
  email: string | null;
  manual_approval_required: boolean;
  metadata?: {
    payoneer_email?: string | null;
    account_name?: string | null;
    proof_reference?: string | null;
    wallet_network?: string | null;
    notes?: string | null;
  };
  created_at: string;
};

type Invoice = {
  id: number;
  invoice_number?: string | null;
  provider_invoice_id?: string | null;
  plan_code?: string | null;
  status: string;
  currency: string;
  amount_minor: number;
  description?: string | null;
  paid_at?: string | null;
  due_at?: string | null;
  created_at?: string | null;
};

type PaymentMethodsPayload = {
  workspace: { role?: string } | null;
  subscription: BillingStatusPayload["billing"] | null;
  providers: PaymentProvider[];
  savedMethods: SavedPaymentMethod[];
  invoices: Invoice[];
  manualInstructions: {
    bank_transfer: string | null;
    crypto_manual: {
      usdt_trc20: string | null;
      usdt_erc20: string | null;
    };
  };
};

function formatDate(value: string | null | undefined) {
  if (!value) return "Not available";
  return new Date(value).toLocaleString();
}

function formatMoney(amountMinor: number, currency: string) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format((amountMinor || 0) / 100);
}

const MANUAL_PROVIDER_OPTIONS = new Set(["payoneer", "bank_transfer", "crypto_manual"]);
const PRIMARY_CHECKOUT_PROVIDERS = ["paystack", "flutterwave"];

export default function BillingCenter() {
  const { showToast } = useToast();
  const [plansPayload, setPlansPayload] = useState<BillingPlansPayload | null>(null);
  const [statusPayload, setStatusPayload] = useState<BillingStatusPayload | null>(null);
  const [paymentPayload, setPaymentPayload] = useState<PaymentMethodsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [selectedPlan, setSelectedPlan] = useState("starter");
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");
  const [selectedCurrency, setSelectedCurrency] = useState("NGN");
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);
  const [manualForm, setManualForm] = useState({
    provider: "payoneer",
    payoneer_email: "",
    account_name: "",
    proof_reference: "",
    wallet_network: "TRC20",
    notes: "",
    proof_file_name: "",
  });

  async function loadPage() {
    setLoading(true);
    try {
      const [plans, status, paymentMethods] = await Promise.all([
        fetchJson<BillingPlansPayload>("/billing/plans"),
        fetchJson<BillingStatusPayload>("/billing/subscription-status"),
        fetchJson<PaymentMethodsPayload>("/billing/payment-methods"),
      ]);
      setPlansPayload(plans);
      setStatusPayload(status);
      setPaymentPayload(paymentMethods);
      setSelectedPlan(status.current_plan || plans.current_plan || "starter");
      setSelectedCurrency(status.billing_currency || plans.currency || "USD");
    } finally {
      setLoading(false);
    }
  }

  async function refreshLocalizedPlans(currencyOverride?: string) {
    const query = new URLSearchParams();
    const country = statusPayload?.billing_country || plansPayload?.country || plansPayload?.billing_country || null;
    if (country) query.set("country", country);
    if (currencyOverride) query.set("currency", currencyOverride);
    const payload = await fetchJson<BillingPlansPayload>(`/billing/plans${query.toString() ? `?${query.toString()}` : ""}`);
    setPlansPayload(payload);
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

  const selectedProviderConfig = useMemo(
    () => paymentPayload?.providers.find((provider) => provider.code === selectedProvider) || null,
    [paymentPayload, selectedProvider],
  );

  const canManageBilling = ["owner", "admin"].includes(String(statusPayload?.workspace?.role || paymentPayload?.workspace?.role || "").toLowerCase());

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

  const visibleProviders = useMemo(
    () => {
      const providers = paymentPayload?.providers.filter((provider) => provider.code !== "stripe") || [];
      const preferred = plansPayload?.preferred_provider;
      if (!preferred) return providers;
      return [...providers].sort((left, right) => {
        if (left.code === preferred) return -1;
        if (right.code === preferred) return 1;
        return 0;
      });
    },
    [paymentPayload, plansPayload],
  );

  const checkoutProviderOrder = useMemo(() => {
    const preferred = plansPayload?.preferred_provider;
    if (!preferred || !PRIMARY_CHECKOUT_PROVIDERS.includes(preferred)) {
      return PRIMARY_CHECKOUT_PROVIDERS;
    }
    return [preferred, ...PRIMARY_CHECKOUT_PROVIDERS.filter((provider) => provider !== preferred)];
  }, [plansPayload]);

  async function openCheckout(provider: string) {
    setBusyAction(`checkout:${provider}`);
    try {
      const payload = await fetchJson<{ checkoutUrl?: string; message?: string }>("/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          plan_code: selectedPlan,
          billing_cycle: billingCycle,
          currency: selectedCurrency,
        }),
      });
      if (payload.checkoutUrl) {
        window.location.href = payload.checkoutUrl;
        return;
      }
      if (payload.message) {
        showToast({ tone: "success", title: "Billing update", description: payload.message });
      }
      await loadPage();
    } finally {
      setBusyAction(null);
    }
  }

  async function submitManualProvider() {
    if (!selectedProvider || !MANUAL_PROVIDER_OPTIONS.has(selectedProvider)) return;
    setBusyAction(`manual:${selectedProvider}`);
    try {
      const payload = await fetchJson<{ message: string }>("/billing/payment-methods", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: selectedProvider,
          type: "manual",
          payoneer_email: manualForm.payoneer_email,
          account_name: manualForm.account_name,
          proof_reference: manualForm.proof_reference || manualForm.proof_file_name,
          wallet_network: manualForm.wallet_network,
          notes: manualForm.notes,
        }),
      });
      showToast({
        tone: "success",
        title: "Payment method recorded",
        description: payload.message || "Manual payment request recorded.",
      });
      setManualForm((current) => ({
        ...current,
        payoneer_email: "",
        account_name: "",
        proof_reference: "",
        notes: "",
        proof_file_name: "",
      }));
      await loadPage();
    } finally {
      setBusyAction(null);
    }
  }

  if (loading) {
    return (
      <AppShell title="Billing" subtitle="Multi-provider billing availability, manual approvals, and plan controls.">
        <PageSkeleton cards={6} />
      </AppShell>
    );
  }

  if (!plansPayload || !statusPayload || !paymentPayload) {
    return (
      <AppShell title="Billing" subtitle="Multi-provider billing availability, manual approvals, and plan controls.">
        <EmptyState title="Billing unavailable" description="Damolix could not load billing plans or provider status." />
      </AppShell>
    );
  }

  return (
      <AppShell
      title="Billing"
      subtitle="Paystack and Flutterwave billing, with local and international payment support."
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
      <div className="grid gap-6">
        <section className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
          <div className="space-y-6">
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
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Primary provider</p>
                  <p className="mt-2 text-lg font-bold capitalize text-slate-950">{statusPayload.provider || "Not set"}</p>
                  <p className="mt-2 text-sm text-slate-700">{statusPayload.cancel_at_period_end ? "Cancellation is scheduled at period end." : "No cancellation is scheduled."}</p>
                </div>
              </div>
            </div>

            <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-black text-slate-950">Billing controls</h2>
              <p className="mt-2 text-sm leading-7 text-slate-700">Use Paystack or Flutterwave to manage Damolix billing.</p>
              <div className="mt-5 grid gap-3">
                <select
                  className="rounded-2xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-950"
                  value={selectedCurrency}
                  onChange={(event) => {
                    const nextCurrency = event.target.value;
                    setSelectedCurrency(nextCurrency);
                    refreshLocalizedPlans(nextCurrency).catch((error) => showToast({
                      tone: "error",
                      title: "Pricing refresh failed",
                      description: error instanceof Error ? error.message : "Localized pricing could not be refreshed.",
                    }));
                  }}
                  disabled={!canManageBilling}
                >
                  {["NGN", "USD", "GBP", "EUR", "GHS", "KES", "ZAR", "CAD", "AUD", "INR", "BRL", "MXN", "PHP", "IDR", "PKR", "BDT", "EGP", "AED", "SAR"].map((currency) => (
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
                {!canManageBilling ? <p className="text-sm font-medium text-slate-600">Only workspace owners and admins can change billing.</p> : null}
              </div>
            </div>
          </div>

          <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-slate-950">Plans</h2>
                <p className="mt-2 text-sm leading-7 text-slate-700">Use Paystack or Flutterwave to manage Damolix billing.</p>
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
                const localizedPrice = billingCycle === "yearly" ? plan.billingCycles.yearly : plan.billingCycles.monthly;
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
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] opacity-70">{plan.name}</p>
                        <p className="mt-2 text-2xl font-black">{localizedPrice.formatted}</p>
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
              {checkoutProviderOrder.map((providerCode) => {
                const provider = paymentPayload.providers.find((item) => item.code === providerCode);
                return (
                  <button
                    key={providerCode}
                    type="button"
                    onClick={() => openCheckout(providerCode).catch((error) => showToast({ tone: "error", title: "Checkout failed", description: error instanceof Error ? error.message : "Checkout failed." }))}
                    disabled={!canManageBilling || !selectedPlanDefinition || busyAction === `checkout:${providerCode}` || !provider?.available}
                    className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
                  >
                    {busyAction === `checkout:${providerCode}` ? "Opening checkout…" : provider?.available ? `Pay with ${provider?.label || providerCode}` : `${provider?.label || providerCode} is not configured yet`}
                  </button>
                );
              })}
              <p className="self-center text-sm font-medium text-slate-700">
                {selectedPlanDefinition ? `${selectedPlanDefinition.name} billed in ${plansPayload.currency}.` : "Select a plan to continue."}
              </p>
            </div>
          </section>
        </section>

        <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-black text-slate-950">Payment methods</h2>
          <p className="mt-2 text-sm leading-7 text-slate-700">Available providers are shown honestly. Paystack and Flutterwave are primary. Manual methods stay available with approval requirements, and unavailable methods explain exactly why they cannot be used.</p>
          <div className="mt-6 grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {visibleProviders.map((provider) => {
              const actionableManual = provider.available && MANUAL_PROVIDER_OPTIONS.has(provider.code);
              const isPrimaryCheckoutProvider = PRIMARY_CHECKOUT_PROVIDERS.includes(provider.code);
              const actionableCheckout = provider.available && isPrimaryCheckoutProvider;
              return (
                <div key={provider.code} className="rounded-[1.6rem] border border-slate-200 bg-slate-50 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-black text-slate-950">{provider.label}</h3>
                      <p className={`mt-2 text-sm font-semibold ${provider.available ? "text-emerald-700" : "text-amber-700"}`}>
                        {provider.available ? `${provider.mode === "manual" ? "Available with manual approval" : "Available"}` : "Unavailable"}
                      </p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${provider.webhookEnabled ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-700"}`}>
                      {provider.webhookEnabled ? "Webhook ready" : "Webhook not ready"}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-7 text-slate-700">{provider.reason || provider.instructions || "Provider is configured."}</p>
                  <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-600">
                    {provider.capabilities.map((capability) => (
                      <span key={capability} className="rounded-full border border-slate-300 px-3 py-1">
                        {capability.replace(/_/g, " ")}
                      </span>
                    ))}
                  </div>
                  <div className="mt-5 flex flex-wrap gap-3">
                    {actionableManual ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedProvider(provider.code);
                          setManualForm((current) => ({ ...current, provider: provider.code }));
                        }}
                        className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white"
                      >
                        Connect payment method
                      </button>
                    ) : actionableCheckout ? (
                      <button
                        type="button"
                        onClick={() => openCheckout(provider.code).catch((error) => showToast({ tone: "error", title: "Checkout failed", description: error instanceof Error ? error.message : "Checkout could not be opened." }))}
                        className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white"
                      >
                        {provider.available ? `Pay with ${provider.label}` : `${provider.label} is not configured yet`}
                      </button>
                    ) : isPrimaryCheckoutProvider ? (
                      <button type="button" disabled className="rounded-2xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-500 disabled:cursor-not-allowed">
                        {provider.label} is not configured yet
                      </button>
                    ) : (
                      <button type="button" disabled className="rounded-2xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-500 disabled:cursor-not-allowed">
                        Connect payment method
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {selectedProviderConfig && MANUAL_PROVIDER_OPTIONS.has(selectedProviderConfig.code) ? (
          <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black text-slate-950">{selectedProviderConfig.label} setup</h2>
            <p className="mt-2 text-sm leading-7 text-slate-700">{selectedProviderConfig.instructions || selectedProviderConfig.reason}</p>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {selectedProviderConfig.code === "payoneer" ? (
                <>
                  <label className="grid gap-2">
                    <span className="text-sm font-semibold text-slate-700">Payoneer email</span>
                    <input className="rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-950" value={manualForm.payoneer_email} onChange={(event) => setManualForm((current) => ({ ...current, payoneer_email: event.target.value }))} />
                  </label>
                  <label className="grid gap-2">
                    <span className="text-sm font-semibold text-slate-700">Account name</span>
                    <input className="rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-950" value={manualForm.account_name} onChange={(event) => setManualForm((current) => ({ ...current, account_name: event.target.value }))} />
                  </label>
                </>
              ) : null}

              {selectedProviderConfig.code === "bank_transfer" ? (
                <>
                  <label className="grid gap-2 md:col-span-2">
                    <span className="text-sm font-semibold text-slate-700">Bank transfer details</span>
                    <textarea readOnly className="min-h-28 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800" value={paymentPayload.manualInstructions.bank_transfer || "Bank transfer details are not configured."} />
                  </label>
                  <label className="grid gap-2">
                    <span className="text-sm font-semibold text-slate-700">Payment proof reference</span>
                    <input className="rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-950" value={manualForm.proof_reference} onChange={(event) => setManualForm((current) => ({ ...current, proof_reference: event.target.value }))} placeholder="Transfer reference or admin note" />
                  </label>
                  <label className="grid gap-2">
                    <span className="text-sm font-semibold text-slate-700">Payment proof upload</span>
                    <input type="file" className="rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-950" onChange={(event) => setManualForm((current) => ({ ...current, proof_file_name: event.target.files?.[0]?.name || "" }))} />
                    <span className="text-xs text-slate-500">Selected file names are recorded for admin review. Attachment storage is not connected in this build.</span>
                  </label>
                </>
              ) : null}

              {selectedProviderConfig.code === "crypto_manual" ? (
                <>
                  <label className="grid gap-2 md:col-span-2">
                    <span className="text-sm font-semibold text-slate-700">Wallet instructions</span>
                    <textarea
                      readOnly
                      className="min-h-28 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800"
                      value={[
                        paymentPayload.manualInstructions.crypto_manual.usdt_trc20 ? `USDT TRC20: ${paymentPayload.manualInstructions.crypto_manual.usdt_trc20}` : null,
                        paymentPayload.manualInstructions.crypto_manual.usdt_erc20 ? `USDT ERC20: ${paymentPayload.manualInstructions.crypto_manual.usdt_erc20}` : null,
                      ].filter(Boolean).join("\n") || "Crypto wallet details are not configured."}
                    />
                  </label>
                  <label className="grid gap-2">
                    <span className="text-sm font-semibold text-slate-700">Network</span>
                    <select className="rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-950" value={manualForm.wallet_network} onChange={(event) => setManualForm((current) => ({ ...current, wallet_network: event.target.value }))}>
                      <option value="TRC20">TRC20</option>
                      <option value="ERC20">ERC20</option>
                    </select>
                  </label>
                  <label className="grid gap-2">
                    <span className="text-sm font-semibold text-slate-700">Transaction reference</span>
                    <input className="rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-950" value={manualForm.proof_reference} onChange={(event) => setManualForm((current) => ({ ...current, proof_reference: event.target.value }))} placeholder="Blockchain transaction hash" />
                  </label>
                </>
              ) : null}

              <label className="grid gap-2 md:col-span-2">
                <span className="text-sm font-semibold text-slate-700">Notes</span>
                <textarea className="min-h-24 rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-950" value={manualForm.notes} onChange={(event) => setManualForm((current) => ({ ...current, notes: event.target.value }))} placeholder="Anything the billing admin should know" />
              </label>
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => submitManualProvider().catch((error) => showToast({ tone: "error", title: "Payment method failed", description: error instanceof Error ? error.message : "Payment method could not be recorded." }))}
                disabled={!canManageBilling || busyAction === `manual:${selectedProviderConfig.code}`}
                className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
              >
                {busyAction === `manual:${selectedProviderConfig.code}` ? "Saving…" : "Submit for manual approval"}
              </button>
              <button
                type="button"
                onClick={() => setSelectedProvider(null)}
                className="rounded-2xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-900"
              >
                Close
              </button>
            </div>
          </section>
        ) : null}

        <section className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
          <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black text-slate-950">Saved payment methods</h2>
            <div className="mt-5 grid gap-3">
              {paymentPayload.savedMethods.length ? paymentPayload.savedMethods.map((method) => (
                <div key={method.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-slate-950">{method.label || method.provider}</p>
                      <p className="mt-1 text-sm text-slate-700">{method.provider} · {method.type} · {method.status}</p>
                      {method.email ? <p className="mt-1 text-sm text-slate-700">{method.email}</p> : null}
                    </div>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${method.manual_approval_required ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"}`}>
                      {method.manual_approval_required ? "Manual approval required" : "Ready"}
                    </span>
                  </div>
                  {method.metadata?.proof_reference ? <p className="mt-3 text-sm text-slate-600">Reference: {method.metadata.proof_reference}</p> : null}
                </div>
              )) : (
                <EmptyState title="No saved payment methods" description="Connect a provider or submit a manual payment method request to see it here." />
              )}
            </div>
          </div>

          <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black text-slate-950">Invoice history</h2>
            <div className="mt-5 grid gap-3">
              {paymentPayload.invoices.length ? paymentPayload.invoices.map((invoice) => (
                <div key={invoice.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-slate-950">{invoice.invoice_number || invoice.provider_invoice_id || `Invoice #${invoice.id}`}</p>
                      <p className="mt-1 text-sm text-slate-700">{invoice.description || invoice.plan_code || "Billing invoice"}</p>
                      <p className="mt-1 text-sm text-slate-700">Created: {formatDate(invoice.created_at)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-slate-950">{formatMoney(invoice.amount_minor, invoice.currency || statusPayload.billing_currency || "USD")}</p>
                      <p className="mt-1 text-sm text-slate-700">{invoice.status}</p>
                    </div>
                  </div>
                </div>
              )) : (
                <EmptyState title="No invoices yet" description="Invoice history will appear here once a paid billing event is recorded." />
              )}
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
