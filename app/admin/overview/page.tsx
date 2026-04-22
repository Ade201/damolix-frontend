"use client";

import { useEffect, useState } from "react";
import { RefreshCcw } from "lucide-react";
import AppShell from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import { EmptyState, PageSkeleton } from "@/components/ui/Feedback";
import { MetricTile, ShellSection, SurfaceCard, TableShell, ToolbarButton } from "@/components/ui/DamolixPrimitives";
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
      subtitle="A platform control center for signups, active usage, workspaces, plans, onboarding completion, country distribution, and billing visibility."
      actions={(
        <ToolbarButton type="button" onClick={() => load("refresh")} disabled={refreshing} icon={RefreshCcw}>
          {refreshing ? "Refreshing…" : "Refresh"}
        </ToolbarButton>
      )}
    >
      {error ? <div className="rounded-[1.5rem] border border-rose-200 bg-rose-50/90 p-4 text-rose-700">{error}</div> : null}

      {loading && !data ? (
        <PageSkeleton cards={6} />
      ) : data ? (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <MetricTile label="Total users" value={data.summary.total_users} accent="slate" />
            <MetricTile label="Active users" value={data.summary.total_active_users} note="Successful logins in the last 30 days" accent="sky" />
            <MetricTile label="Total signups" value={data.summary.total_signups} note={`${data.summary.signups_last_30_days} new in 30 days`} accent="mint" />
            <MetricTile label="Tracked visits" value={data.summary.total_visit_events} note={data.summary.visits_tracked ? "Auth and login events currently tracked." : "Visits are not tracked yet."} accent="amber" />
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <MetricTile label="Workspaces" value={data.summary.total_workspaces} accent="violet" />
            <MetricTile label="Subscriptions" value={data.summary.total_subscriptions} note={`${data.summary.active_subscriptions} active or trialing`} accent="slate" />
            <MetricTile label="Support submissions" value={data.summary.total_support_submissions} accent="amber" />
            <MetricTile label="Today actions" value={data.usage.todayActions} accent="sky" />
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <MetricTile label="Campaigns" value={data.summary.total_campaigns} accent="slate" />
            <MetricTile label="Leads" value={data.summary.total_leads} accent="sky" />
            <MetricTile label="Email verified" value={data.verification.email_verified} accent="mint" />
            <MetricTile label="Onboarding complete" value={data.verification.onboarding_completed} note={`${data.verification.phone_verified} phone verified`} accent="amber" />
          </div>

          <SurfaceCard>
            <ShellSection
              eyebrow="Platform operations"
              title="Platform stats"
              description="Live commercial and workflow performance pulled from the backend analytics layer."
            />
            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              {data.platformBreakdown.length ? data.platformBreakdown.map((item) => (
                <div key={item.platform} className="rounded-[1.5rem] border border-slate-200/80 bg-slate-50/84 p-5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-base font-bold tracking-tight capitalize text-slate-950">{item.platform}</p>
                    <p className="text-sm font-semibold text-slate-600">{item.actions} actions</p>
                  </div>
                  <div className="mt-4 grid gap-2 text-sm text-slate-600">
                    <p>Successful: <span className="font-semibold text-slate-950">{item.successful_actions}</span></p>
                    <p>Failed: <span className="font-semibold text-slate-950">{item.failed_actions}</span></p>
                    <p>Campaigns: <span className="font-semibold text-slate-950">{item.campaigns}</span></p>
                    <p>Response rate: <span className="font-semibold text-slate-950">{item.response_rate}%</span></p>
                  </div>
                </div>
              )) : (
                <EmptyState title="No platform activity yet" description="Platform metrics appear here after campaigns, leads, and actions are recorded." />
              )}
            </div>
          </SurfaceCard>

          <div className="grid gap-6 xl:grid-cols-3">
            <SurfaceCard tone="spotlight">
              <h2 className="text-xl font-black text-slate-900">Country distribution</h2>
              <div className="mt-5 space-y-3">
                {data.countryDistribution.map((item) => (
                  <div key={item.label} className="flex items-center justify-between rounded-[1.3rem] bg-white/88 px-4 py-3 text-sm">
                    <span className="font-semibold text-slate-900">{item.label}</span>
                    <span className="text-slate-600">{item.count}</span>
                  </div>
                ))}
              </div>
            </SurfaceCard>

            <SurfaceCard tone="spotlight">
              <h2 className="text-xl font-black text-slate-900">Billing country / currency</h2>
              <div className="mt-5 space-y-3">
                {data.billingDistribution.map((item) => (
                  <div key={item.label} className="flex items-center justify-between rounded-[1.3rem] bg-white/88 px-4 py-3 text-sm">
                    <span className="font-semibold text-slate-900">{item.label}</span>
                    <span className="text-slate-600">{item.count}</span>
                  </div>
                ))}
              </div>
            </SurfaceCard>

            <SurfaceCard tone="spotlight">
              <h2 className="text-xl font-black text-slate-900">Plans and trials</h2>
              <div className="mt-5 space-y-3">
                {data.plans.map((item) => (
                  <div key={item.label} className="flex items-center justify-between rounded-[1.3rem] bg-white/88 px-4 py-3 text-sm">
                    <span className="font-semibold text-slate-900">{item.label}</span>
                    <span className="text-slate-600">{item.count}</span>
                  </div>
                ))}
              </div>
            </SurfaceCard>
          </div>

          <TableShell
            title="Recent signups"
            description="New users with country, billing, currency, and auth-provider visibility for support and commercial review."
          >
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200/80">
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Country</th>
                  <th className="px-4 py-3">Billing</th>
                  <th className="px-4 py-3">Auth</th>
                  <th className="px-4 py-3">Created</th>
                </tr>
              </thead>
              <tbody>
                {data.recentSignups.map((item) => (
                  <tr key={item.id} className="border-b border-slate-100/80 align-top">
                    <td className="px-4 py-4">
                      <p className="font-semibold text-slate-950">{item.name}</p>
                      <p className="text-slate-600">{item.email || "No email"}</p>
                    </td>
                    <td className="px-4 py-4">{item.country || "Not set"}</td>
                    <td className="px-4 py-4">{item.billing_country || "Not set"} / {item.currency_preference || "N/A"}</td>
                    <td className="px-4 py-4 capitalize">{item.auth_provider}</td>
                    <td className="px-4 py-4">{new Date(item.created_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableShell>
        </div>
      ) : null}
    </AppShell>
  );
}
