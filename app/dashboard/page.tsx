"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Activity, BarChart3, MessageCircleReply, MousePointerClick, RefreshCcw, ShieldMinus, Target } from "lucide-react";
import AppShell from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import { EmptyState, PageSkeleton } from "@/components/ui/Feedback";
import { fetchJson } from "@/lib/api";

type DashboardActivity = {
  id: number;
  action_type: string;
  status: string;
  note: string | null;
  executed_at?: string;
  created_at?: string;
  campaign_name?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  email?: string | null;
};

type DashboardPayload = {
  success: boolean;
  summary: {
    campaigns: number;
    activeCampaigns: number;
    pausedCampaigns: number;
    draftCampaigns: number;
    leads: number;
    replied: number;
    ignored: number;
    todayActions: number;
  };
  syncedAt: string;
  recentActivity: DashboardActivity[];
  platformBreakdown: Array<{ platform: string; count: number }>;
  topCampaigns: Array<{
    id: number;
    name: string;
    platform: string;
    status: string;
    total_actions: number;
    successful_actions: number;
    failed_actions: number;
    leads_count: number;
    steps_count: number;
    updated_at: string | null;
  }>;
};

function MetricCard({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  tone: string;
}) {
  return (
    <div className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-500">{label}</p>
        <div className={`flex h-10 w-10 items-center justify-center rounded-2xl ${tone}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <p className="mt-4 text-4xl font-black text-slate-950">{value}</p>
    </div>
  );
}

function formatTimestamp(value: string) {
  return new Date(value).toLocaleString();
}

function activityLabel(item: DashboardActivity) {
  const actor = [item.first_name, item.last_name].filter(Boolean).join(" ").trim() || item.email || "Workspace item";
  const title = String(item.action_type || "activity")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

  if (item.campaign_name) {
    return `${title} on ${item.campaign_name}`;
  }

  return `${title} for ${actor}`;
}

export default function DashboardPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = useCallback(async (mode: "initial" | "refresh" = "initial") => {
    if (mode === "initial") {
      setLoading(true);
      setError(null);
    } else {
      setRefreshing(true);
    }

    try {
      const payload = await fetchJson<DashboardPayload>("/dashboard/overview");
      setData(payload);
      setError(null);
      if (mode === "refresh") {
        showToast({
          tone: "success",
          title: "Dashboard refreshed",
          description: `Synced ${formatTimestamp(payload.syncedAt)}.`,
        });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Dashboard refresh failed.";
      setError(message);
      showToast({
        tone: "error",
        title: mode === "refresh" ? "Refresh failed" : "Dashboard load failed",
        description: message,
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDashboard("initial");
  }, [loadDashboard]);

  const subtitle = useMemo(() => {
    if (!data?.syncedAt) {
      return "Live workspace summary from the backend. Refresh to pull current campaigns, leads, activity, and attachments.";
    }
    return `Live workspace summary from the backend. Last synced ${formatTimestamp(data.syncedAt)}.`;
  }, [data?.syncedAt]);

  return (
    <AppShell
      title="Dashboard"
      subtitle={subtitle}
      actions={(
        <button
          type="button"
          onClick={() => loadDashboard("refresh")}
          disabled={refreshing}
          className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCcw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          {refreshing ? "Refreshing…" : "Refresh"}
        </button>
      )}
    >
      {error ? <div className="mb-6 rounded-3xl border border-rose-200 bg-rose-50 p-4 text-rose-700">{error}</div> : null}

      {loading && !data ? (
        <PageSkeleton cards={5} />
      ) : data ? (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            <MetricCard label="Campaigns" value={data.summary.campaigns} icon={Target} tone="bg-slate-100 text-slate-700" />
            <MetricCard label="Leads" value={data.summary.leads} icon={Activity} tone="bg-cyan-100 text-cyan-700" />
            <MetricCard label="Replied" value={data.summary.replied} icon={MessageCircleReply} tone="bg-emerald-100 text-emerald-700" />
            <MetricCard label="Ignored" value={data.summary.ignored} icon={ShieldMinus} tone="bg-amber-100 text-amber-700" />
            <MetricCard label="Today Actions" value={data.summary.todayActions} icon={MousePointerClick} tone="bg-sky-100 text-sky-700" />
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
            <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-black text-slate-900">Top Campaigns</h2>
                  <p className="mt-1 text-sm text-slate-600">Ranked from current backend activity and attachment totals.</p>
                </div>
                <div className="rounded-2xl bg-slate-100 px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-600">
                  {data.summary.activeCampaigns} active • {data.summary.pausedCampaigns} paused • {data.summary.draftCampaigns} draft
                </div>
              </div>

              <div className="mt-5 space-y-3">
                {data.topCampaigns.length ? (
                  data.topCampaigns.map((campaign) => (
                    <div key={campaign.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{campaign.name}</p>
                          <p className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                            {campaign.platform} • {campaign.status}
                          </p>
                        </div>
                        <p className="text-xs text-slate-500">
                          {campaign.updated_at ? `Updated ${formatTimestamp(campaign.updated_at)}` : "No update timestamp"}
                        </p>
                      </div>
                      <div className="mt-4 grid gap-3 sm:grid-cols-4">
                        <div className="rounded-2xl bg-white p-3">
                          <p className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Actions</p>
                          <p className="mt-2 text-2xl font-black text-slate-950">{campaign.total_actions}</p>
                        </div>
                        <div className="rounded-2xl bg-white p-3">
                          <p className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Successful</p>
                          <p className="mt-2 text-2xl font-black text-emerald-700">{campaign.successful_actions}</p>
                        </div>
                        <div className="rounded-2xl bg-white p-3">
                          <p className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Attached Leads</p>
                          <p className="mt-2 text-2xl font-black text-slate-950">{campaign.leads_count}</p>
                        </div>
                        <div className="rounded-2xl bg-white p-3">
                          <p className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Failed</p>
                          <p className="mt-2 text-2xl font-black text-rose-600">{campaign.failed_actions}</p>
                        </div>
                      </div>
                    </div>
                  ))
                ) : <EmptyState title="No campaign activity" description="Launch or sync a campaign to populate live performance cards here." />}
              </div>
            </section>

            <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-100 text-sky-700">
                  <BarChart3 className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-xl font-black text-slate-900">Platform Breakdown</h2>
                  <p className="text-sm text-slate-600">Current action volume by platform.</p>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                {data.platformBreakdown.length ? (
                  data.platformBreakdown.map((item) => {
                    const total = data.platformBreakdown.reduce((sum, entry) => sum + Number(entry.count || 0), 0) || 1;
                    const width = Math.max(8, Math.round((Number(item.count || 0) / total) * 100));
                    return (
                      <div key={item.platform} className="rounded-2xl bg-slate-50 p-4">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-sm font-semibold capitalize text-slate-900">{item.platform}</p>
                          <p className="text-sm font-black text-slate-900">{item.count}</p>
                        </div>
                        <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200">
                          <div className="h-full rounded-full bg-sky-600" style={{ width: `${width}%` }} />
                        </div>
                      </div>
                    );
                  })
                ) : <EmptyState title="No platform activity" description="Connected channels and outbound actions will appear here once activity reaches the backend." />}
              </div>
            </section>
          </div>

          <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black text-slate-900">Recent Activity</h2>
            <p className="mt-1 text-sm text-slate-600">Latest workspace actions from backend activity logs.</p>
            <div className="mt-5 space-y-3">
              {data.recentActivity.length ? (
                data.recentActivity.map((item) => {
                  const stamp = item.executed_at || item.created_at || data.syncedAt;
                  return (
                    <div key={item.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{activityLabel(item)}</p>
                          <p className="mt-1 text-sm text-slate-600">{item.note || "No additional note recorded."}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs uppercase tracking-[0.18em] text-slate-500">{item.status || "success"}</p>
                          <p className="mt-1 text-xs text-slate-500">{formatTimestamp(stamp)}</p>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : <EmptyState title="No recent activity" description="Workspace actions, campaign updates, and lead events will appear here as they happen." />}
            </div>
          </section>
        </div>
      ) : null}
    </AppShell>
  );
}
