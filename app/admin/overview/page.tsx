"use client";

import { useEffect, useState } from "react";
import { RefreshCcw } from "lucide-react";
import AppShell from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import { EmptyState, PageSkeleton } from "@/components/ui/Feedback";
import { fetchJson } from "@/lib/api";

type AdminOverviewPayload = {
  role: string;
  summary: {
    total_users: number;
    total_active_users: number;
    total_signups: number;
    signups_last_30_days: number;
    total_visit_events: number;
    total_subscriptions: number;
    active_subscriptions: number;
    total_support_submissions: number;
    visits_tracked: boolean;
    total_workspaces: number;
    total_campaigns: number;
    total_leads: number;
  };
  usage: {
    campaigns: number;
    activeCampaigns: number;
    pausedCampaigns: number;
    draftCampaigns: number;
    leads: number;
    replied: number;
    ignored: number;
    todayActions: number;
  };
  platformBreakdown: Array<{
    platform: string;
    actions: number;
    successful_actions: number;
    failed_actions: number;
    response_rate: number;
    campaigns: number;
  }>;
  countryDistribution: Array<{ label: string; count: number }>;
  billingDistribution: Array<{ label: string; count: number }>;
  verification: {
    email_verified: number;
    phone_verified: number;
    onboarding_completed: number;
  };
  plans: Array<{ label: string; count: number }>;
  recentSignups: Array<{
    id: number;
    name: string;
    email: string | null;
    country: string | null;
    billing_country: string | null;
    currency_preference: string | null;
    auth_provider: string;
    created_at: string;
  }>;
};

function StatCard({ label, value, note }: { label: string; value: string | number; note?: string }) {
  return (
    <div className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-500">{label}</p>
      <p className="mt-3 text-3xl font-black text-slate-950">{value}</p>
      {note ? <p className="mt-2 text-sm text-slate-600">{note}</p> : null}
    </div>
  );
}

export default function AdminOverviewPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<AdminOverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load(mode: "initial" | "refresh" = "initial") {
    if (mode === "initial") setLoading(true);
    else setRefreshing(true);
    try {
      const payload = await fetchJson<AdminOverviewPayload>("/admin/overview");
      setData(payload);
      setError(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Admin overview failed to load.";
      setError(message);
      showToast({ tone: "error", title: "Admin overview failed", description: message });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    load("initial");
  }, []);

  return (
    <AppShell
      title="Admin Overview"
      subtitle="Business visibility for signups, active users, tracked visits, workspace totals, and live platform usage."
      actions={(
        <button
          type="button"
          onClick={() => load("refresh")}
          disabled={refreshing}
          className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
        >
          <RefreshCcw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          {refreshing ? "Refreshing…" : "Refresh"}
        </button>
      )}
    >
      {error ? <div className="mb-6 rounded-3xl border border-rose-200 bg-rose-50 p-4 text-rose-700">{error}</div> : null}
      {loading && !data ? (
        <PageSkeleton cards={6} />
      ) : data ? (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total Users" value={data.summary.total_users} />
            <StatCard label="Active Users" value={data.summary.total_active_users} note="Successful logins in the last 30 days" />
            <StatCard label="Total Signups" value={data.summary.total_signups} note={`${data.summary.signups_last_30_days} new in 30 days`} />
            <StatCard label="Tracked Visits" value={data.summary.total_visit_events} note={data.summary.visits_tracked ? "Visit tracking currently reflects auth/login events." : "Visits are not tracked yet."} />
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Workspaces" value={data.summary.total_workspaces} />
            <StatCard label="Subscriptions" value={data.summary.total_subscriptions} note={`${data.summary.active_subscriptions} active or trialing`} />
            <StatCard label="Support Submissions" value={data.summary.total_support_submissions} />
            <StatCard label="Today Actions" value={data.usage.todayActions} />
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Campaigns" value={data.summary.total_campaigns} />
            <StatCard label="Leads" value={data.summary.total_leads} />
            <StatCard label="Email Verified" value={data.verification.email_verified} />
            <StatCard label="Onboarding Complete" value={data.verification.onboarding_completed} note={`${data.verification.phone_verified} phone verified`} />
          </div>

          <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black text-slate-900">Platform Stats</h2>
            <p className="mt-2 text-sm text-slate-600">Live platform and outreach performance pulled from the backend analytics layer.</p>
            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              {data.platformBreakdown.length ? data.platformBreakdown.map((item) => (
                <div key={item.platform} className="rounded-2xl bg-slate-50 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold capitalize text-slate-900">{item.platform}</p>
                    <p className="text-sm text-slate-600">{item.actions} actions</p>
                  </div>
                  <div className="mt-3 grid gap-1 text-sm text-slate-700">
                    <p>Successful: {item.successful_actions}</p>
                    <p>Failed: {item.failed_actions}</p>
                    <p>Campaigns: {item.campaigns}</p>
                    <p>Response rate: {item.response_rate}%</p>
                  </div>
                </div>
              )) : (
                <EmptyState title="No platform activity yet" description="Platform metrics appear here after campaigns, leads, and actions are recorded." />
              )}
            </div>
          </section>

          <section className="grid gap-6 xl:grid-cols-3">
            <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-black text-slate-900">Country Distribution</h2>
              <div className="mt-5 space-y-3">
                {data.countryDistribution.map((item) => (
                  <div key={item.label} className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-sm">
                    <span className="font-semibold text-slate-900">{item.label}</span>
                    <span className="text-slate-600">{item.count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-black text-slate-900">Billing Distribution</h2>
              <div className="mt-5 space-y-3">
                {data.billingDistribution.map((item) => (
                  <div key={item.label} className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-sm">
                    <span className="font-semibold text-slate-900">{item.label}</span>
                    <span className="text-slate-600">{item.count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-black text-slate-900">Plans And Trials</h2>
              <div className="mt-5 space-y-3">
                {data.plans.map((item) => (
                  <div key={item.label} className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-sm">
                    <span className="font-semibold text-slate-900">{item.label}</span>
                    <span className="text-slate-600">{item.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black text-slate-900">Recent Signups</h2>
            <div className="mt-5 overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="px-3 py-3">User</th>
                    <th className="px-3 py-3">Country</th>
                    <th className="px-3 py-3">Billing</th>
                    <th className="px-3 py-3">Auth</th>
                    <th className="px-3 py-3">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentSignups.map((item) => (
                    <tr key={item.id} className="border-b border-slate-100">
                      <td className="px-3 py-3">
                        <p className="font-semibold text-slate-900">{item.name}</p>
                        <p className="text-slate-600">{item.email || "No email"}</p>
                      </td>
                      <td className="px-3 py-3">{item.country || "Not set"}</td>
                      <td className="px-3 py-3">{item.billing_country || "Not set"} / {item.currency_preference || "N/A"}</td>
                      <td className="px-3 py-3 capitalize">{item.auth_provider}</td>
                      <td className="px-3 py-3">{new Date(item.created_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : null}
    </AppShell>
  );
}
