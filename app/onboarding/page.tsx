"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Building2, Globe2, Layers3 } from "lucide-react";
import CountrySelect from "@/components/CountrySelect";
import { useToast } from "@/components/ToastProvider";
import { InlineLoading, PageSkeleton } from "@/components/ui/Feedback";
import { Pill, SurfaceCard } from "@/components/ui/DamolixPrimitives";
import { fetchJson } from "@/lib/api";
import { countryByCode, currencyForCountry } from "@/lib/geo";
import {
  getStoredSession,
  persistSession,
  resolvePostAuthPath,
  type AuthSession,
} from "@/lib/auth";

type OnboardingResponse = {
  success: boolean;
  token: string;
  dashboardPath: string;
  user: AuthSession["user"];
  workspaces?: AuthSession["workspaces"];
  currentWorkspace?: AuthSession["currentWorkspace"];
};

const channelOptions = ["linkedin", "email", "whatsapp", "x"];

export default function OnboardingPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [useSeparateBillingCountry, setUseSeparateBillingCountry] =
    useState(false);
  const [form, setForm] = useState({
    account_type: "individual",
    primary_use_case: "",
    preferred_channels: ["linkedin"],
    currency_preference: "USD",
    country: "US",
    billing_country: "US",
    trial_choice: "",
    workspace_name: "",
  });

  useEffect(() => {
    const stored = getStoredSession();
    if (!stored) {
      router.replace("/auth");
      return;
    }
    if (stored.user.onboarding_completed) {
      router.replace(resolvePostAuthPath(stored));
      return;
    }
    setForm((current) => ({
      ...current,
      country: stored.user.country || current.country,
      billing_country:
        stored.user.billing_country ||
        stored.user.country ||
        current.billing_country,
      currency_preference:
        stored.user.currency_preference ||
        currencyForCountry(
          stored.user.billing_country ||
            stored.user.country ||
            current.billing_country,
        ),
    }));
    setSession(stored);
  }, [router]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const payload = await fetchJson<OnboardingResponse>("/auth/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const nextSession = {
        token: payload.token,
        user: payload.user,
        dashboardPath: payload.dashboardPath,
        workspaces: payload.workspaces || [],
        currentWorkspace: payload.currentWorkspace || null,
      };
      persistSession(nextSession);
      showToast({
        tone: "success",
        title: "Workspace configured",
        description: "Your Damolix setup is ready.",
      });
      router.replace(resolvePostAuthPath(nextSession));
    } catch (error) {
      const nextMessage =
        error instanceof Error ? error.message : "Something went wrong. Please try again.";
      setMessage(nextMessage);
      showToast({
        tone: "error",
        title: "Onboarding failed",
        description: nextMessage,
      });
    } finally {
      setSubmitting(false);
    }
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-[#f4f7fb] px-3 py-4 sm:px-6 sm:py-8">
        <div className="mx-auto max-w-4xl">
          <PageSkeleton cards={2} />
        </div>
      </div>
    );
  }

  const selectedBillingCountry = countryByCode(form.billing_country);

  return (
    <div className="min-h-screen bg-[#f4f7fb] px-3 py-4 sm:px-6 sm:py-8">
      <div className="mx-auto grid max-w-6xl gap-8 xl:grid-cols-[0.92fr_1.08fr]">
        <SurfaceCard
          tone="dark"
          className="flex flex-col justify-between p-5 sm:p-7 lg:p-8"
        >
          <div>
            <Pill tone="dark">Damolix setup</Pill>
            <h1 className="mt-5 max-w-md text-4xl font-black tracking-tight text-white sm:text-5xl">
              Set up your workspace and get ready to start.
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-7 text-slate-300">
              Choose how you plan to use Damolix so we can tailor your
              experience from the start.{" "}
            </p>
          </div>

          <div className="mt-8 space-y-4">
            {[
              {
                icon: Building2,
                title: "Tailored experience",
                body: "Your setup adapts to how you work — whether you're an individual or a team.",
              },
              {
                icon: Globe2,
                title: "Localized setup",
                body: `Your location helps us set the right currency (${selectedBillingCountry.currency}) and preferences.`,
              },
              {
                icon: Layers3,
                title: "Ready from day one",
                body: "We pre-configure your workspace so you can start immediately.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-[1.5rem] border border-white/10 bg-white/8 p-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-semibold text-white">{item.title}</p>
                      <p className="mt-1 text-sm text-slate-300">{item.body}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-8 flex items-center justify-between gap-3 rounded-[1.5rem] border border-white/10 bg-white/8 p-4 text-sm text-slate-200">
            <div>
              <p className="font-semibold text-white">
                Signed in as {session.user.email}
              </p>
              <p className="mt-1 text-slate-300">
                You’ll be taken straight into your workspace once setup is
                complete.
              </p>
            </div>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 font-semibold text-white transition hover:text-sky-200"
            >
              Back to app
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </SurfaceCard>

        <SurfaceCard className="p-5 sm:p-7 lg:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-sky-700">
            Onboarding
          </p>
          <h2 className="mt-3 text-4xl font-black tracking-tight text-slate-950">
            Finish setting up your workspace{" "}
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600">
            Tell us how you plan to use Damolix so we can personalize your
            workspace.
          </p>
          {message ? (
            <div className="mt-4 rounded-[1.5rem] border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              {message}
            </div>
          ) : null}

          <form
            className="mt-6 grid gap-4 md:grid-cols-2 sm:mt-8 sm:gap-5"
            onSubmit={submit}
          >
            <label className="space-y-2">
              <span className="text-sm font-semibold text-slate-700">
                Account type
              </span>
              <select
                className="w-full rounded-[1.15rem] border border-slate-200/80 bg-white/90 px-4 py-3"
                value={form.account_type}
                onChange={(event) =>
                  setForm({ ...form, account_type: event.target.value })
                }
              >
                <option value="individual">Individual account</option>
                <option value="agency">Agency or team account</option>
              </select>
            </label>

            <label className="space-y-2">
              <span className="text-sm font-semibold text-slate-700">
                What will you use Damolix for?{" "}
              </span>
              <input
                className="w-full rounded-[1.15rem] border border-slate-200/80 bg-white/90 px-4 py-3"
                value={form.primary_use_case}
                onChange={(event) =>
                  setForm({ ...form, primary_use_case: event.target.value })
                }
                placeholder="e.g. Lead generation, outreach, client management..."
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm font-semibold text-slate-700">
                Your currency
              </span>
              <div className="rounded-[1.15rem] border border-slate-200/80 bg-slate-50/80 px-4 py-3 text-slate-900">
                {form.currency_preference}
              </div>
              <p className="text-xs text-slate-500">
                Billing country {selectedBillingCountry.label} maps to{" "}
                {selectedBillingCountry.currency}.
              </p>
            </label>

            <label className="space-y-2">
              <span className="text-sm font-semibold text-slate-700">
                Choose a plan to explore{" "}
              </span>
              <select
                className="w-full rounded-[1.15rem] border border-slate-200/80 bg-white/90 px-4 py-3"
                value={form.trial_choice}
                onChange={(event) =>
                  setForm({ ...form, trial_choice: event.target.value })
                }
              >
                <option value="">Select a trial</option>
                <option value="starter">Starter trial</option>
                <option value="growth">Growth trial</option>
                <option value="agency">Agency trial</option>
              </select>
            </label>

            <CountrySelect
              label="Country"
              value={form.country}
              onChange={(nextValue) =>
                setForm((current) => ({
                  ...current,
                  country: nextValue,
                  billing_country: useSeparateBillingCountry
                    ? current.billing_country
                    : nextValue,
                  currency_preference: currencyForCountry(
                    useSeparateBillingCountry
                      ? current.billing_country
                      : nextValue,
                  ),
                }))
              }
            />

            <label className="space-y-2">
              <span className="text-sm font-semibold text-slate-700">
                Billing preferences
              </span>
              <label className="flex items-start gap-3 rounded-[1.15rem] border border-slate-200/80 bg-slate-50/80 px-4 py-3 text-sm text-slate-700">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={useSeparateBillingCountry}
                  onChange={(event) => {
                    const nextValue = event.target.checked;
                    setUseSeparateBillingCountry(nextValue);
                    if (!nextValue) {
                      setForm((current) => ({
                        ...current,
                        billing_country: current.country,
                        currency_preference: currencyForCountry(
                          current.country,
                        ),
                      }));
                    }
                  }}
                />
                <span>
                  Use a different billing country from your main country
                </span>
              </label>
            </label>

            {useSeparateBillingCountry ? (
              <CountrySelect
                label="Billing country"
                value={form.billing_country}
                onChange={(nextValue) =>
                  setForm({
                    ...form,
                    billing_country: nextValue,
                    currency_preference: currencyForCountry(nextValue),
                  })
                }
                helperText="Search by country, ISO code, dial code, or currency."
              />
            ) : null}

            {form.account_type === "agency" ? (
              <label className="space-y-2 md:col-span-2">
                <span className="text-sm font-semibold text-slate-700">
                  Workspace name
                </span>
                <input
                  className="w-full rounded-[1.15rem] border border-slate-200/80 bg-white/90 px-4 py-3"
                  value={form.workspace_name}
                  onChange={(event) =>
                    setForm({ ...form, workspace_name: event.target.value })
                  }
                  placeholder="Acme RevOps"
                />
              </label>
            ) : null}

            <div className="space-y-3 md:col-span-2">
              <p className="text-sm font-semibold text-slate-700">
                Preferred channels
              </p>
              <div className="flex flex-wrap gap-3">
                {channelOptions.map((channel) => {
                  const active = form.preferred_channels.includes(channel);
                  return (
                    <button
                      key={channel}
                      type="button"
                      disabled={submitting}
                      onClick={() =>
                        setForm((current) => ({
                          ...current,
                          preferred_channels: active
                            ? current.preferred_channels.filter(
                                (item) => item !== channel,
                              )
                            : [...current.preferred_channels, channel],
                        }))
                      }
                      className={`rounded-[1.05rem] border px-4 py-2 text-sm font-semibold transition ${active ? "border-slate-950 bg-slate-950 text-white shadow-[0_24px_60px_-36px_rgba(15,23,42,0.55)]" : "border-slate-300 bg-white/80 text-slate-700 hover:border-slate-400 hover:bg-slate-50"}`}
                    >
                      {channel}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 md:col-span-2">
              <button
                disabled={submitting}
                className="w-full rounded-[1.2rem] bg-slate-950 px-5 py-3.5 text-sm font-semibold text-white shadow-[0_18px_40px_rgba(15,23,42,0.18)] transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Setting things up..." : "Finish setup"}
              </button>
              {submitting ? (
                <InlineLoading label="Getting your workspace ready..." />
              ) : null}
            </div>
          </form>
        </SurfaceCard>
      </div>
    </div>
  );
}
