"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Banknote,
  CheckCircle2,
  CreditCard,
  Globe2,
  Landmark,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import FadeIn from "@/components/ui/FadeIn";
import FormSection from "@/components/ui/FormSection";
import HoverLift from "@/components/ui/HoverLift";
import Inline from "@/components/ui/Inline";
import MetricCard from "@/components/ui/MetricCard";
import PageHeader from "@/components/ui/PageHeader";
import PressScale from "@/components/ui/PressScale";
import ResponsiveTable, { type ResponsiveTableColumn } from "@/components/ui/ResponsiveTable";
import SectionCard from "@/components/ui/SectionCard";
import Stack from "@/components/ui/Stack";
import StaggerGroup from "@/components/ui/StaggerGroup";
import DrawerPanel from "@/components/ui/DrawerPanel";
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

function titleCase(value: string | null | undefined) {
  if (!value) return "Not set";
  return value
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

const MANUAL_PROVIDER_OPTIONS = new Set(["payoneer", "bank_transfer", "crypto_manual"]);
const PRIMARY_CHECKOUT_PROVIDERS = ["paystack", "flutterwave"];
const SUPPORTED_CURRENCIES = ["NGN", "USD", "GBP", "EUR", "GHS", "KES", "ZAR", "CAD", "AUD", "INR", "BRL", "MXN", "PHP", "IDR", "PKR", "BDT", "EGP", "AED", "SAR"];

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

  const visibleProviders = useMemo(() => {
    const providers = paymentPayload?.providers.filter((provider) => provider.code !== "stripe") || [];
    const preferred = plansPayload?.preferred_provider;
    if (!preferred) return providers;
    return [...providers].sort((left, right) => {
      if (left.code === preferred) return -1;
      if (right.code === preferred) return 1;
      return 0;
    });
  }, [paymentPayload, plansPayload]);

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
      setSelectedProvider(null);
      await loadPage();
    } finally {
      setBusyAction(null);
    }
  }

  const savedMethodColumns: ResponsiveTableColumn<SavedPaymentMethod>[] = [
    {
      key: "method",
      label: "Method",
      render: (method) => (
        <Stack gap={4}>
          <strong className="text-sm font-semibold text-slate-950">{method.label || titleCase(method.provider)}</strong>
          <span className="text-sm text-slate-600">{titleCase(method.provider)} · {titleCase(method.type)} · {titleCase(method.status)}</span>
          {method.email ? <span className="text-sm text-slate-600">{method.email}</span> : null}
        </Stack>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (method) => (
        <span className={method.manual_approval_required ? "damolix-pill-warning" : "damolix-pill-success"}>
          {method.manual_approval_required ? "Manual approval required" : "Ready"}
        </span>
      ),
    },
    {
      key: "reference",
      label: "Reference",
      render: (method) => method.metadata?.proof_reference || "No reference",
    },
    {
      key: "created",
      label: "Added",
      render: (method) => formatDate(method.created_at),
    },
  ];

  const invoiceColumns: ResponsiveTableColumn<Invoice>[] = [
    {
      key: "invoice",
      label: "Invoice",
      render: (invoice) => (
        <Stack gap={4}>
          <strong className="text-sm font-semibold text-slate-950">{invoice.invoice_number || invoice.provider_invoice_id || `Invoice #${invoice.id}`}</strong>
          <span className="text-sm text-slate-600">{invoice.description || invoice.plan_code || "Billing invoice"}</span>
        </Stack>
      ),
    },
    {
      key: "amount",
      label: "Amount",
      render: (invoice) => formatMoney(invoice.amount_minor, invoice.currency || statusPayload?.billing_currency || "USD"),
    },
    {
      key: "status",
      label: "Status",
      render: (invoice) => titleCase(invoice.status),
    },
    {
      key: "created",
      label: "Created",
      render: (invoice) => formatDate(invoice.created_at),
    },
  ];

  if (loading) {
    return (
      <AppShell title="Billing" subtitle="Paystack and Flutterwave billing, with local and international payment support.">
        <PageSkeleton cards={6} />
      </AppShell>
    );
  }

  if (!plansPayload || !statusPayload || !paymentPayload) {
    return (
      <AppShell title="Billing" subtitle="Paystack and Flutterwave billing, with local and international payment support.">
        <EmptyState title="Billing unavailable" description="Damolix could not load billing plans or provider status." />
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Billing"
      subtitle="Paystack and Flutterwave billing, with local and international payment support."
      actions={
        <PressScale
          type="button"
          onClick={() => loadPage().catch(() => null)}
          className="damolix-button-secondary"
        >
          Refresh billing
        </PressScale>
      }
    >
      <Stack gap={24}>
        <FadeIn>
          <PageHeader
            eyebrow="Damolix billing"
            title="Localized plans with provider-aware checkout"
            description="Choose a plan, review market pricing, and route billing through the payment providers that are actually available for this workspace."
            badge={<span className="damolix-pill-dark">{plansPayload.currency} pricing</span>}
            actions={
              <Inline gap={12}>
                <span className="damolix-pill">{plansPayload.billing_country || plansPayload.country || "Global workspace"}</span>
                <span className="damolix-pill-success">{titleCase(plansPayload.preferred_provider || "flutterwave")} preferred</span>
              </Inline>
            }
          />
        </FadeIn>

        <FadeIn delay={40}>
          <StaggerGroup className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <HoverLift>
              <MetricCard
                label="Current plan"
                value={statusPayload.current_plan_label}
                note={`Status: ${titleCase(statusPayload.subscription_status)}`}
                icon={Sparkles}
                accent="sky"
              />
            </HoverLift>
            <HoverLift>
              <MetricCard
                label="Billing currency"
                value={statusPayload.billing_currency}
                note={`Country: ${statusPayload.billing_country || plansPayload.country || "Not set"}`}
                icon={Globe2}
                accent="mint"
              />
            </HoverLift>
            <HoverLift>
              <MetricCard
                label="Renewal"
                value={statusPayload.renewal_date ? formatDate(statusPayload.renewal_date) : "Not scheduled"}
                note={statusPayload.cancel_at_period_end ? "Cancellation is scheduled at period end." : "No cancellation is scheduled."}
                icon={ShieldCheck}
                accent="amber"
              />
            </HoverLift>
            <HoverLift>
              <MetricCard
                label="Primary provider"
                value={titleCase(statusPayload.provider)}
                note={statusPayload.trial_ends_at ? `Trial ends ${formatDate(statusPayload.trial_ends_at)}` : "No active trial is running."}
                icon={Wallet}
                accent="slate"
              />
            </HoverLift>
          </StaggerGroup>
        </FadeIn>

        <FadeIn delay={80}>
          <SectionCard
            eyebrow="Plans"
            title="Choose how this workspace pays"
            description="Localized pricing comes from the backend pricing engine. Currency changes fetch recalculated plan amounts and keep provider routing intact."
            tone="hero"
            actions={
              <Inline gap={12}>
                <select
                  className="rounded-[18px] border border-white/12 bg-white/8 px-4 py-3 text-sm font-medium text-white"
                  value={billingCycle}
                  onChange={(event) => setBillingCycle(event.target.value as "monthly" | "yearly")}
                  disabled={!canManageBilling}
                >
                  <option value="monthly">Monthly billing</option>
                  <option value="yearly">Yearly billing</option>
                </select>
              </Inline>
            }
          >
            <div className="grid gap-8 xl:grid-cols-[1.1fr_0.9fr]">
              <Stack gap={24}>
                <div className="grid gap-4 lg:grid-cols-2">
                  {plansPayload.plans.map((plan) => {
                    const localizedPrice = billingCycle === "yearly" ? plan.billingCycles.yearly : plan.billingCycles.monthly;
                    const active = selectedPlan === plan.code;
                    const current = statusPayload.current_plan === plan.code;

                    return (
                      <HoverLift key={plan.code}>
                        <button
                          type="button"
                          onClick={() => setSelectedPlan(plan.code)}
                          className={`w-full rounded-[24px] border p-6 text-left ${
                            active
                              ? "border-white/18 bg-white/12 text-white shadow-[0_24px_80px_rgba(2,8,23,0.22)]"
                              : "border-white/10 bg-white/6 text-white/90"
                          }`}
                        >
                          <Stack gap={16}>
                            <Inline gap={12} justify="space-between" align="flex-start">
                              <Stack gap={8}>
                                <span className="text-[12px] font-bold uppercase tracking-[0.22em] text-white/60">{plan.name}</span>
                                <span className="text-[32px] font-bold leading-none tracking-[-0.04em] text-white">{localizedPrice.formatted}</span>
                                <span className="text-sm leading-7 text-white/72">{plan.description}</span>
                              </Stack>
                              {current ? <span className="damolix-pill-success">Current plan</span> : null}
                            </Inline>
                            <div className="grid gap-2 text-sm leading-7 text-white/78">
                              {plan.features.map((feature) => (
                                <div key={feature} className="flex items-start gap-2">
                                  <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-white/88" />
                                  <span>{feature}</span>
                                </div>
                              ))}
                            </div>
                          </Stack>
                        </button>
                      </HoverLift>
                    );
                  })}
                </div>
              </Stack>

              <Stack gap={24}>
                <FormSection
                  title="Localized pricing"
                  description="Set the billing currency for this workspace. Nigerian workspaces default to NGN, and pricing is market-adjusted rather than direct exchange conversion."
                >
                  <Stack gap={12}>
                    <select
                      className="rounded-[18px] border border-white/12 bg-white/90 px-4 py-3 text-sm font-medium text-slate-950"
                      value={selectedCurrency}
                      onChange={(event) => {
                        const nextCurrency = event.target.value;
                        setSelectedCurrency(nextCurrency);
                        refreshLocalizedPlans(nextCurrency).catch((error) =>
                          showToast({
                            tone: "error",
                            title: "Pricing refresh failed",
                            description: error instanceof Error ? error.message : "Localized pricing could not be refreshed.",
                          }),
                        );
                      }}
                      disabled={!canManageBilling}
                    >
                      {SUPPORTED_CURRENCIES.map((currency) => (
                        <option key={currency} value={currency}>
                          {currency}
                        </option>
                      ))}
                    </select>
                    <PressScale
                      type="button"
                      onClick={() =>
                        saveCurrency().catch((error) =>
                          showToast({
                            tone: "error",
                            title: "Currency save failed",
                            description: error instanceof Error ? error.message : "Currency update failed.",
                          }),
                        )
                      }
                      disabled={!canManageBilling || busyAction === "currency"}
                      className="damolix-button-primary"
                    >
                      {busyAction === "currency" ? "Saving…" : "Save billing currency"}
                    </PressScale>
                    {!canManageBilling ? <p className="text-sm leading-7 text-white/72">Only workspace owners and admins can change billing.</p> : null}
                  </Stack>
                </FormSection>

                <FormSection
                  title="Preferred checkout"
                  description={selectedPlanDefinition ? `${selectedPlanDefinition.name} will be billed in ${plansPayload.currency}.` : "Select a plan to continue."}
                >
                  <Stack gap={12}>
                    {checkoutProviderOrder.map((providerCode) => {
                      const provider = paymentPayload.providers.find((item) => item.code === providerCode);
                      const disabled = !canManageBilling || !selectedPlanDefinition || busyAction === `checkout:${providerCode}` || !provider?.available;

                      return (
                        <PressScale
                          key={providerCode}
                          type="button"
                          onClick={() =>
                            openCheckout(providerCode).catch((error) =>
                              showToast({
                                tone: "error",
                                title: "Checkout failed",
                                description: error instanceof Error ? error.message : "Checkout failed.",
                              }),
                            )
                          }
                          disabled={disabled}
                          className={provider?.available ? "damolix-button-primary" : "damolix-button-secondary"}
                        >
                          {busyAction === `checkout:${providerCode}`
                            ? "Opening checkout…"
                            : provider?.available
                              ? `Pay with ${provider?.label || providerCode}`
                              : `${provider?.label || providerCode} is not configured yet`}
                        </PressScale>
                      );
                    })}
                  </Stack>
                </FormSection>
              </Stack>
            </div>
          </SectionCard>
        </FadeIn>

        <FadeIn delay={120}>
          <SectionCard
            eyebrow="Providers"
            title="Payment providers"
            description="Paystack and Flutterwave are the active gateways. Manual methods remain available where approval or proof is required."
          >
            <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
              {visibleProviders.map((provider) => {
                const actionableManual = provider.available && MANUAL_PROVIDER_OPTIONS.has(provider.code);
                const isPrimaryCheckoutProvider = PRIMARY_CHECKOUT_PROVIDERS.includes(provider.code);
                const actionableCheckout = provider.available && isPrimaryCheckoutProvider;

                return (
                  <HoverLift key={provider.code}>
                    <div className="rounded-[24px] border border-slate-200/90 bg-white/82 p-6 shadow-[0_18px_40px_rgba(15,23,42,0.06)]">
                      <Stack gap={16}>
                        <Inline gap={12} justify="space-between" align="flex-start">
                          <Stack gap={8}>
                            <h3 className="text-[20px] font-semibold tracking-[-0.03em] text-slate-950">{provider.label}</h3>
                            <span className={provider.available ? "damolix-pill-success" : "damolix-pill-warning"}>
                              {provider.available ? (provider.mode === "manual" ? "Manual approval required" : "Available now") : "Requires setup"}
                            </span>
                          </Stack>
                          <div className="rounded-[18px] bg-slate-100 p-3 text-slate-700">
                            {provider.code === "bank_transfer" ? <Landmark className="h-5 w-5" /> : provider.code === "crypto_manual" ? <Banknote className="h-5 w-5" /> : <CreditCard className="h-5 w-5" />}
                          </div>
                        </Inline>

                        <p className="text-sm leading-7 text-slate-600">{provider.reason || provider.instructions || "Provider is configured."}</p>

                        <Inline gap={8}>
                          {provider.capabilities.map((capability) => (
                            <span key={capability} className="rounded-full border border-slate-200 px-3 py-1 text-[12px] font-medium text-slate-600">
                              {capability.replace(/_/g, " ")}
                            </span>
                          ))}
                        </Inline>

                        <Inline gap={12}>
                          {actionableManual ? (
                            <PressScale
                              type="button"
                              onClick={() => {
                                setSelectedProvider(provider.code);
                                setManualForm((current) => ({ ...current, provider: provider.code }));
                              }}
                              className="damolix-button-primary"
                            >
                              Connect payment method
                            </PressScale>
                          ) : actionableCheckout ? (
                            <PressScale
                              type="button"
                              onClick={() =>
                                openCheckout(provider.code).catch((error) =>
                                  showToast({
                                    tone: "error",
                                    title: "Checkout failed",
                                    description: error instanceof Error ? error.message : "Checkout could not be opened.",
                                  }),
                                )
                              }
                              className="damolix-button-primary"
                            >
                              Pay with {provider.label}
                            </PressScale>
                          ) : (
                            <PressScale type="button" disabled className="damolix-button-secondary">
                              {isPrimaryCheckoutProvider ? `${provider.label} is not configured yet` : "Manual approval required"}
                            </PressScale>
                          )}

                          <span className={provider.webhookEnabled ? "damolix-pill-success" : "damolix-pill"}>
                            {provider.webhookEnabled ? "Webhook ready" : "Webhook inactive"}
                          </span>
                        </Inline>
                      </Stack>
                    </div>
                  </HoverLift>
                );
              })}
            </div>
          </SectionCard>
        </FadeIn>

        <FadeIn delay={160}>
          <SectionCard
            eyebrow="Manual billing"
            title="Fallback methods and approval workflows"
            description="Use manual billing when a direct gateway is not the right fit. Damolix keeps the request, proof reference, and approval state visible to the workspace."
          >
            <div className="grid gap-4 xl:grid-cols-3">
              <HoverLift>
                <FormSection
                  title="Payoneer"
                  description="Collect the Payoneer email and account details, then wait for admin approval before the workspace is billed."
                >
                  <PressScale
                    type="button"
                    onClick={() => {
                      setSelectedProvider("payoneer");
                      setManualForm((current) => ({ ...current, provider: "payoneer" }));
                    }}
                    className="damolix-button-secondary"
                  >
                    Connect Payoneer
                  </PressScale>
                </FormSection>
              </HoverLift>

              <HoverLift>
                <FormSection
                  title="Bank transfer"
                  description={paymentPayload.manualInstructions.bank_transfer || "Bank transfer details are not configured yet."}
                >
                  <PressScale
                    type="button"
                    onClick={() => {
                      setSelectedProvider("bank_transfer");
                      setManualForm((current) => ({ ...current, provider: "bank_transfer" }));
                    }}
                    className="damolix-button-secondary"
                  >
                    Submit bank transfer proof
                  </PressScale>
                </FormSection>
              </HoverLift>

              <HoverLift>
                <FormSection
                  title="Crypto manual"
                  description={
                    paymentPayload.manualInstructions.crypto_manual.usdt_trc20 || paymentPayload.manualInstructions.crypto_manual.usdt_erc20
                      ? [
                          paymentPayload.manualInstructions.crypto_manual.usdt_trc20 ? `USDT TRC20: ${paymentPayload.manualInstructions.crypto_manual.usdt_trc20}` : null,
                          paymentPayload.manualInstructions.crypto_manual.usdt_erc20 ? `USDT ERC20: ${paymentPayload.manualInstructions.crypto_manual.usdt_erc20}` : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")
                      : "Crypto wallet details are not configured yet."
                  }
                >
                  <PressScale
                    type="button"
                    onClick={() => {
                      setSelectedProvider("crypto_manual");
                      setManualForm((current) => ({ ...current, provider: "crypto_manual" }));
                    }}
                    className="damolix-button-secondary"
                  >
                    Submit crypto payment
                  </PressScale>
                </FormSection>
              </HoverLift>
            </div>
          </SectionCard>
        </FadeIn>

        <FadeIn delay={200}>
          <div className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
            <SectionCard
              eyebrow="Payment methods"
              title="Saved methods"
              description="Connected payment methods and manual approvals are stored here for the workspace."
            >
              <ResponsiveTable
                columns={savedMethodColumns}
                rows={paymentPayload.savedMethods}
                rowKey={(method) => method.id}
                empty={<EmptyState title="No saved payment methods" description="Connect a provider or submit a manual payment request to see it here." />}
              />
            </SectionCard>

            <SectionCard
              eyebrow="Invoices"
              title="Invoice history"
              description="Paid and pending billing activity appears here once Damolix records the invoice event."
            >
              <ResponsiveTable
                columns={invoiceColumns}
                rows={paymentPayload.invoices}
                rowKey={(invoice) => invoice.id}
                empty={<EmptyState title="No invoices yet" description="Invoice history will appear here once a paid billing event is recorded." />}
              />
            </SectionCard>
          </div>
        </FadeIn>
      </Stack>

      <DrawerPanel
        open={Boolean(selectedProviderConfig && MANUAL_PROVIDER_OPTIONS.has(selectedProviderConfig.code))}
        title={selectedProviderConfig ? `${selectedProviderConfig.label} setup` : "Manual provider setup"}
        description={selectedProviderConfig?.instructions || selectedProviderConfig?.reason || "Provide the details needed for manual billing approval."}
        onClose={() => setSelectedProvider(null)}
      >
        {selectedProviderConfig ? (
          <Stack gap={24}>
            {selectedProviderConfig.code === "payoneer" ? (
              <FormSection title="Payoneer details" description="Submit the Payoneer account that should be used for this workspace.">
                <div className="grid gap-4 md:grid-cols-2">
                  <label className="grid gap-2">
                    <span>Payoneer email</span>
                    <input
                      className="rounded-[18px] border border-slate-200 px-4 py-3 text-sm text-slate-950"
                      value={manualForm.payoneer_email}
                      onChange={(event) => setManualForm((current) => ({ ...current, payoneer_email: event.target.value }))}
                    />
                  </label>
                  <label className="grid gap-2">
                    <span>Account name</span>
                    <input
                      className="rounded-[18px] border border-slate-200 px-4 py-3 text-sm text-slate-950"
                      value={manualForm.account_name}
                      onChange={(event) => setManualForm((current) => ({ ...current, account_name: event.target.value }))}
                    />
                  </label>
                </div>
              </FormSection>
            ) : null}

            {selectedProviderConfig.code === "bank_transfer" ? (
              <FormSection title="Bank transfer proof" description="Use the configured bank details, then submit the transfer reference or uploaded proof name for review.">
                <div className="grid gap-4">
                  <label className="grid gap-2">
                    <span>Bank transfer details</span>
                    <textarea
                      readOnly
                      className="min-h-28 rounded-[18px] border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800"
                      value={paymentPayload.manualInstructions.bank_transfer || "Bank transfer details are not configured."}
                    />
                  </label>
                  <div className="grid gap-4 md:grid-cols-2">
                    <label className="grid gap-2">
                      <span>Payment proof reference</span>
                      <input
                        className="rounded-[18px] border border-slate-200 px-4 py-3 text-sm text-slate-950"
                        value={manualForm.proof_reference}
                        onChange={(event) => setManualForm((current) => ({ ...current, proof_reference: event.target.value }))}
                        placeholder="Transfer reference or admin note"
                      />
                    </label>
                    <label className="grid gap-2">
                      <span>Payment proof upload</span>
                      <input
                        type="file"
                        className="rounded-[18px] border border-slate-200 px-4 py-3 text-sm text-slate-950"
                        onChange={(event) => setManualForm((current) => ({ ...current, proof_file_name: event.target.files?.[0]?.name || "" }))}
                      />
                    </label>
                  </div>
                  <p className="text-sm leading-7 text-slate-600">Selected file names are recorded for admin review. Attachment storage is not connected in this build.</p>
                </div>
              </FormSection>
            ) : null}

            {selectedProviderConfig.code === "crypto_manual" ? (
              <FormSection title="Crypto transaction" description="Use the configured wallet and submit the network plus on-chain transaction reference for manual confirmation.">
                <div className="grid gap-4">
                  <label className="grid gap-2">
                    <span>Wallet instructions</span>
                    <textarea
                      readOnly
                      className="min-h-28 rounded-[18px] border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800"
                      value={[
                        paymentPayload.manualInstructions.crypto_manual.usdt_trc20 ? `USDT TRC20: ${paymentPayload.manualInstructions.crypto_manual.usdt_trc20}` : null,
                        paymentPayload.manualInstructions.crypto_manual.usdt_erc20 ? `USDT ERC20: ${paymentPayload.manualInstructions.crypto_manual.usdt_erc20}` : null,
                      ].filter(Boolean).join("\n") || "Crypto wallet details are not configured."}
                    />
                  </label>
                  <div className="grid gap-4 md:grid-cols-2">
                    <label className="grid gap-2">
                      <span>Network</span>
                      <select
                        className="rounded-[18px] border border-slate-200 px-4 py-3 text-sm text-slate-950"
                        value={manualForm.wallet_network}
                        onChange={(event) => setManualForm((current) => ({ ...current, wallet_network: event.target.value }))}
                      >
                        <option value="TRC20">TRC20</option>
                        <option value="ERC20">ERC20</option>
                      </select>
                    </label>
                    <label className="grid gap-2">
                      <span>Transaction reference</span>
                      <input
                        className="rounded-[18px] border border-slate-200 px-4 py-3 text-sm text-slate-950"
                        value={manualForm.proof_reference}
                        onChange={(event) => setManualForm((current) => ({ ...current, proof_reference: event.target.value }))}
                        placeholder="Blockchain transaction hash"
                      />
                    </label>
                  </div>
                </div>
              </FormSection>
            ) : null}

            <FormSection title="Admin notes" description="Add any context the billing admin should see while approving this request.">
              <label className="grid gap-2">
                <span>Notes</span>
                <textarea
                  className="min-h-24 rounded-[18px] border border-slate-200 px-4 py-3 text-sm text-slate-950"
                  value={manualForm.notes}
                  onChange={(event) => setManualForm((current) => ({ ...current, notes: event.target.value }))}
                  placeholder="Anything the billing admin should know"
                />
              </label>
            </FormSection>

            <Inline gap={12}>
              <PressScale
                type="button"
                onClick={() =>
                  submitManualProvider().catch((error) =>
                    showToast({
                      tone: "error",
                      title: "Payment method failed",
                      description: error instanceof Error ? error.message : "Payment method could not be recorded.",
                    }),
                  )
                }
                disabled={!canManageBilling || busyAction === `manual:${selectedProviderConfig.code}`}
                className="damolix-button-primary"
              >
                {busyAction === `manual:${selectedProviderConfig.code}` ? "Saving…" : "Submit for manual approval"}
              </PressScale>
              <PressScale type="button" onClick={() => setSelectedProvider(null)} className="damolix-button-secondary">
                Close
              </PressScale>
            </Inline>
          </Stack>
        ) : null}
      </DrawerPanel>
    </AppShell>
  );
}
