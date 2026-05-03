"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Banknote,
  CreditCard,
  Globe2,
  Landmark,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";

import AppShell from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import {
  ShellSection,
  SurfaceCard,
  MetricTile,
  ToolbarButton,
  Pill,
} from "@/components/ui/DamolixPrimitives";
import { EmptyState, PageSkeleton } from "@/components/ui/Feedback";
import { fetchJson } from "@/lib/api";

type BillingPlan = {
  code: string;
  name: string;
  description: string;
  billingCycles: {
    monthly: { formatted: string };
    yearly: { formatted: string };
  };
};

type BillingPlansPayload = {
  currency: string;
  country: string | null;
  preferred_provider?: string | null;
  current_plan: string;
  plans: BillingPlan[];
};

type BillingStatusPayload = {
  current_plan: string;
  current_plan_label: string;
  subscription_status: string;
  billing_country: string | null;
  billing_currency: string;
  renewal_date: string | null;
  provider: string | null;
  workspace: { role?: string } | null;
};

type PaymentProvider = {
  code: string;
  label: string;
  available: boolean;
  mode: string;
  webhookEnabled: boolean;
};

type PaymentMethodsPayload = {
  providers: PaymentProvider[];
};

const PRIMARY_CHECKOUT_PROVIDERS = ["paystack", "flutterwave"];

function formatDate(value: string | null) {
  if (!value) return "Not scheduled";
  return new Date(value).toLocaleDateString();
}

export default function BillingCenter() {
  const { showToast } = useToast();

  const [plansPayload, setPlansPayload] =
    useState<BillingPlansPayload | null>(null);

  const [statusPayload, setStatusPayload] =
    useState<BillingStatusPayload | null>(null);

  const [providersPayload, setProvidersPayload] =
    useState<PaymentMethodsPayload | null>(null);

  const [selectedPlan, setSelectedPlan] = useState("starter");

  const [billingCycle, setBillingCycle] =
    useState<"monthly" | "yearly">("monthly");

  const [busyAction, setBusyAction] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);

  async function loadPage() {
    setLoading(true);

    try {
      const [plans, status, providers] = await Promise.all([
        fetchJson("/billing/plans"),
        fetchJson("/billing/subscription-status"),
        fetchJson("/billing/payment-methods"),
      ]);

      setPlansPayload(plans);
      setStatusPayload(status);
      setProvidersPayload(providers);

      setSelectedPlan(status.current_plan);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPage().catch(() =>
      showToast({
        tone: "error",
        title: "Billing load failed",
        description: "Unable to load billing workspace.",
      })
    );
  }, []);

  const checkoutProviderOrder = useMemo(() => {
    const preferred = plansPayload?.preferred_provider;

    if (!preferred || !PRIMARY_CHECKOUT_PROVIDERS.includes(preferred)) {
      return PRIMARY_CHECKOUT_PROVIDERS;
    }

    return [
      preferred,
      ...PRIMARY_CHECKOUT_PROVIDERS.filter((p) => p !== preferred),
    ];
  }, [plansPayload]);

  async function openCheckout(provider: string) {
    setBusyAction(provider);

    try {
      const payload = await fetchJson("/billing/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          provider,
          plan_code: selectedPlan,
          billing_cycle: billingCycle,
          currency: plansPayload?.currency,
        }),
      });

      if (payload.checkoutUrl) {
        window.location.href = payload.checkoutUrl;
        return;
      }

      if (payload.message) {
        showToast({
          tone: "success",
          title: "Billing updated",
          description: payload.message,
        });
      }

      await loadPage();
    } finally {
      setBusyAction(null);
    }
  }

  if (loading) {
    return (
      <AppShell title="Billing">
        <PageSkeleton cards={6} />
      </AppShell>
    );
  }

  if (!plansPayload || !statusPayload || !providersPayload) {
    return (
      <AppShell title="Billing">
        <EmptyState
          title="Billing unavailable"
          description="Workspace billing console could not load."
        />
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Billing"
      subtitle="Manage subscription, providers and workspace billing configuration."
      actions={<ToolbarButton onClick={loadPage}>Refresh</ToolbarButton>}
    >
      <div className="space-y-6">

        {/* STATUS STRIP */}

        <div className="grid gap-4 md:grid-cols-4">

          <MetricTile
            label="Plan"
            value={statusPayload.current_plan_label}
            icon={Sparkles}
          />

          <MetricTile
            label="Currency"
            value={statusPayload.billing_currency}
            icon={Globe2}
          />

          <MetricTile
            label="Renewal"
            value={formatDate(statusPayload.renewal_date)}
            icon={ShieldCheck}
          />

          <MetricTile
            label="Provider"
            value={statusPayload.provider || "Not set"}
            icon={Wallet}
          />

        </div>


        {/* PLAN SELECTOR */}

        <SurfaceCard>

          <ShellSection
            eyebrow="Subscription"
            title="Workspace plan"
            description="Select the plan used for this workspace."
          />

          <div className="grid gap-3 lg:grid-cols-2">

            {plansPayload.plans.map((plan) => {

              const price =
                billingCycle === "yearly"
                  ? plan.billingCycles.yearly.formatted
                  : plan.billingCycles.monthly.formatted;

              const active = selectedPlan === plan.code;

              return (
                <button
                  key={plan.code}
                  onClick={() => setSelectedPlan(plan.code)}
                  className={`rounded-lg border px-5 py-5 text-left transition
                  ${
                    active
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <p className="text-xs font-semibold uppercase tracking-wider opacity-70">
                    {plan.name}
                  </p>

                  <p className="mt-1 text-2xl font-semibold">
                    {price}
                  </p>

                  <p className="mt-2 text-sm opacity-70">
                    {plan.description}
                  </p>

                </button>
              );
            })}

          </div>

        </SurfaceCard>


        {/* CHECKOUT PROVIDERS */}

        <SurfaceCard>

          <ShellSection
            eyebrow="Checkout"
            title="Choose payment provider"
            description="Continue checkout using an available provider."
          />

          <div className="grid gap-3 md:grid-cols-2">

            {checkoutProviderOrder.map((providerCode) => {

              const provider =
                providersPayload.providers.find(
                  (p) => p.code === providerCode
                );

              const disabled =
                !provider?.available ||
                busyAction === providerCode;

              return (
                <button
                  key={providerCode}
                  disabled={disabled}
                  onClick={() => openCheckout(providerCode)}
                  className={`rounded-lg border px-5 py-4 text-left transition
                  ${
                    provider?.available
                      ? "border-slate-200 bg-white hover:border-slate-300"
                      : "border-slate-200 bg-slate-50 text-slate-400"
                  }`}
                >
                  <div className="flex items-center justify-between">

                    <span className="font-medium">
                      {busyAction === providerCode
                        ? "Opening checkout…"
                        : `Pay with ${provider?.label}`}
                    </span>

                    <Pill
                      tone={
                        provider?.available
                          ? "success"
                          : "warning"
                      }
                    >
                      {provider?.available
                        ? "Available"
                        : "Not configured"}
                    </Pill>

                  </div>

                </button>
              );
            })}

          </div>

        </SurfaceCard>

      </div>
    </AppShell>
  );
}