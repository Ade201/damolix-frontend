"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import CountrySelect from "@/components/CountrySelect";
import DialCodeSelect from "@/components/DialCodeSelect";
import { useToast } from "@/components/ToastProvider";
import { InlineLoading, PageSkeleton } from "@/components/ui/Feedback";
import { fetchJson } from "@/lib/api";
import { countryByCode, currencyForCountry, dialCodeForCountry } from "@/lib/geo";
import { getStoredSession, persistSession, resolvePostAuthPath, type AuthSession } from "@/lib/auth";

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
  const [form, setForm] = useState({
    account_type: "individual",
    primary_use_case: "",
    preferred_channels: ["linkedin"],
    currency_preference: "USD",
    country: "US",
    billing_country: "US",
    phone_country_code: "+1",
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
      billing_country: stored.user.billing_country || stored.user.country || current.billing_country,
      currency_preference: stored.user.currency_preference || currencyForCountry(stored.user.billing_country || stored.user.country || current.billing_country),
      phone_country_code: stored.user.phone_country_code || current.phone_country_code,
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
      const nextMessage = error instanceof Error ? error.message : "Onboarding failed.";
      setMessage(nextMessage);
      showToast({ tone: "error", title: "Onboarding failed", description: nextMessage });
    } finally {
      setSubmitting(false);
    }
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-slate-50 px-6 py-10">
        <div className="mx-auto max-w-4xl">
          <PageSkeleton cards={2} />
        </div>
      </div>
    );
  }

  const selectedBillingCountry = countryByCode(form.billing_country);

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(34,197,94,0.12),_transparent_30%),linear-gradient(180deg,_#f8fafc_0%,_#eef2ff_100%)] px-6 py-10">
      <div className="mx-auto max-w-4xl rounded-[2.5rem] border border-white/60 bg-white/85 p-8 shadow-xl backdrop-blur">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-emerald-600">Onboarding</p>
        <h1 className="mt-3 text-4xl font-black text-slate-900">Configure your workspace</h1>
        <p className="mt-3 text-sm text-slate-600">This determines whether you land in the individual workspace or the agency/team workspace.</p>
        {message ? <div className="mt-4 rounded-3xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{message}</div> : null}

        <form className="mt-8 grid gap-5 md:grid-cols-2" onSubmit={submit}>
          <label className="space-y-2">
            <span className="text-sm font-semibold text-slate-700">Account type</span>
            <select className="w-full rounded-2xl border border-slate-200 px-4 py-3" value={form.account_type} onChange={(event) => setForm({ ...form, account_type: event.target.value })}>
              <option value="individual">Individual account</option>
              <option value="agency">Agency or team account</option>
            </select>
          </label>

          <label className="space-y-2">
            <span className="text-sm font-semibold text-slate-700">Primary use case</span>
            <input className="w-full rounded-2xl border border-slate-200 px-4 py-3" value={form.primary_use_case} onChange={(event) => setForm({ ...form, primary_use_case: event.target.value })} placeholder="Lead gen, outbound sales, client operations…" />
          </label>

          <label className="space-y-2">
            <span className="text-sm font-semibold text-slate-700">Currency preference</span>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900">
              {form.currency_preference}
            </div>
            <p className="text-xs text-slate-500">Billing country {selectedBillingCountry.label} maps to {selectedBillingCountry.currency}.</p>
          </label>

          <label className="space-y-2">
            <span className="text-sm font-semibold text-slate-700">Trial choice</span>
            <select className="w-full rounded-2xl border border-slate-200 px-4 py-3" value={form.trial_choice} onChange={(event) => setForm({ ...form, trial_choice: event.target.value })}>
              <option value="">Select a trial</option>
              <option value="starter">Starter trial</option>
              <option value="growth">Growth trial</option>
              <option value="agency">Agency trial</option>
            </select>
          </label>

          <CountrySelect
            label="Country"
            value={form.country}
            onChange={(nextValue) => setForm({ ...form, country: nextValue, phone_country_code: dialCodeForCountry(nextValue) })}
          />

          <CountrySelect
            label="Billing country"
            value={form.billing_country}
            onChange={(nextValue) => setForm({ ...form, billing_country: nextValue, currency_preference: currencyForCountry(nextValue) })}
            helperText="Search by country, ISO code, dial code, or currency."
          />

          <DialCodeSelect
            label="Phone country code"
            value={form.phone_country_code}
            onChange={(nextValue) => setForm({ ...form, phone_country_code: nextValue })}
          />

          {form.account_type === "agency" ? (
            <label className="space-y-2 md:col-span-2">
              <span className="text-sm font-semibold text-slate-700">Workspace name</span>
              <input className="w-full rounded-2xl border border-slate-200 px-4 py-3" value={form.workspace_name} onChange={(event) => setForm({ ...form, workspace_name: event.target.value })} placeholder="Acme RevOps" />
            </label>
          ) : null}

          <div className="space-y-3 md:col-span-2">
            <p className="text-sm font-semibold text-slate-700">Preferred channels</p>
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
                          ? current.preferred_channels.filter((item) => item !== channel)
                          : [...current.preferred_channels, channel],
                      }))
                    }
                    className={`rounded-2xl border px-4 py-2 text-sm font-semibold ${active ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 text-slate-700"}`}
                  >
                    {channel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 md:col-span-2">
            <button disabled={submitting} className="w-full rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60">
              {submitting ? "Completing setup…" : "Complete onboarding"}
            </button>
            {submitting ? <InlineLoading label="Saving workspace preferences and preparing your dashboard…" /> : null}
          </div>
        </form>
      </div>
    </div>
  );
}
