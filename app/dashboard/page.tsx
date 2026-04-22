"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Activity, BarChart3, MessageCircleReply, MousePointerClick, RefreshCcw, ShieldMinus, Target } from "lucide-react";
import AppShell from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import { EmptyState, PageSkeleton } from "@/components/ui/Feedback";
import { MetricTile, Pill, ShellSection, SurfaceCard, ToolbarButton } from "@/components/ui/DamolixPrimitives";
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

function formatTimestamp(value: string) {
  return new Date(value).toLocaleString();
}

function activityLabel(item: DashboardActivity) {
  const actor = [item.first_name, item.last_name].filter(Boolean).join(" ").trim() || item.email || "Workspace item";
  const title = String(item.action_type || "activity")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

  return item.campaign_name ? `${title} on ${item.campaign_name}` : `${title} for ${actor}`;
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
      return "An executive-grade overview of campaign activity, lead movement, and platform execution backed by live workspace data.";
    }
    return `An executive-grade overview of campaign activity, lead movement, and platform execution. Last synced ${formatTimestamp(data.syncedAt)}.`;
  }, [data?.syncedAt]);

  return (
    <AppShell
      title="Dashboard"
      subtitle={subtitle}
      actions={(
        <ToolbarButton type="button" onClick={() => loadDashboard("refresh")} disabled={refreshing} icon={RefreshCcw}>
          {refreshing ? "Refreshing…" : "Refresh"}
        </ToolbarButton>
      )}
    >
      {error ? <div className="rounded-[1.5rem] border border-rose-200 bg-rose-50/90 p-4 text-rose-700">{error}</div> : null}

      {loading && !data ? (
        <PageSkeleton cards={5} />
      ) : data ? (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            <MetricTile label="Campaigns" value={data.summary.campaigns} icon={Target} accent="slate" />
            <MetricTile label="Leads" value={data.summary.leads} icon={Activity} accent="sky" />
            <MetricTile label="Replied" value={data.summary.replied} icon={MessageCircleReply} accent="mint" />
            <MetricTile label="Ignored" value={data.summary.ignored} icon={ShieldMinus} accent="amber" />
            <MetricTile label="Today actions" value={data.summary.todayActions} icon={MousePointerClick} accent="violet" />
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
            <SurfaceCard>
              <ShellSection
                eyebrow="Campaign performance"
                title="Top campaigns"
                description="Ranked from current backend activity, response patterns, and lead attachment totals."
                actions={<Pill tone="dark">{data.summary.activeCampaigns} active • {data.summary.pausedCampaigns} paused • {data.summary.draftCampaigns} draft</Pill>}
              />

              <div className="mt-5 space-y-3">
                {data.topCampaigns.length ? (
                  data.topCampaigns.map((campaign) => (
                    <div key={campaign.id} className="rounded-[1.6rem] border border-slate-200/80 bg-slate-50/84 p-5">
                      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                        <div>
                          <p className="text-base font-bold tracking-tight text-slate-950">{campaign.name}</p>
                          <p className="mt-2 text-xs uppercase tracking-[0.18em] text-slate-500">
                            {campaign.platform} • {campaign.status}
                          </p>
                        </div>
                        <p className="text-xs text-slate-500">
                          {campaign.updated_at ? `Updated ${formatTimestamp(campaign.updated_at)}` : "No update timestamp"}
                        </p>
                      </div>
                      <div className="mt-4 grid gap-3 sm:grid-cols-4">
                        {[
                          ["Actions", campaign.total_actions, "text-slate-950"],
                          ["Successful", campaign.successful_actions, "text-emerald-700"],
                          ["Attached leads", campaign.leads_count, "text-slate-950"],
                          ["Failed", campaign.failed_actions, "text-rose-600"],
                        ].map(([label, value, tone]) => (
                          <div key={String(label)} className="rounded-[1.2rem] bg-white p-4">
                            <p className="text-[11px] uppercase tracking-[0.18em] text-slate-500">{label}</p>
                            <p className={`mt-2 text-2xl font-black ${tone}`}>{value}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                ) : (
                  <EmptyState title="No campaign activity" description="Launch or sync a campaign to populate live performance cards here." />
                )}
              </div>
            </SurfaceCard>

            <SurfaceCard tone="spotlight">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-[18px] bg-[#dce6ff] text-[#4e67ef]">
                  <BarChart3 className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-xl font-black text-slate-900">Platform breakdown</h2>
                  <p className="text-sm text-slate-600">Action volume and execution weight by platform.</p>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                {data.platformBreakdown.length ? (
                  data.platformBreakdown.map((item) => {
                    const total = data.platformBreakdown.reduce((sum, entry) => sum + Number(entry.count || 0), 0) || 1;
                    const width = Math.max(8, Math.round((Number(item.count || 0) / total) * 100));
                    return (
                      <div key={item.platform} className="rounded-[1.4rem] bg-white/86 p-4">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-sm font-semibold capitalize text-slate-900">{item.platform}</p>
                          <p className="text-sm font-black text-slate-900">{item.count}</p>
                        </div>
                        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-200">
                          <div className="h-full rounded-full bg-[#5b7cfa]" style={{ width: `${width}%` }} />
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <EmptyState title="No platform activity" description="Connected channels and outbound actions will appear here once activity reaches the backend." />
                )}
              </div>
            </SurfaceCard>
          </div>

          <SurfaceCard>
            <ShellSection
              eyebrow="Recent movement"
              title="Recent activity"
              description="Backend-backed workspace actions, sequenced for operators who need clarity fast."
            />

            <div className="mt-5 space-y-3">
              {data.recentActivity.length ? (
                data.recentActivity.map((item) => (
                  <div key={item.id} className="rounded-[1.5rem] border border-slate-200/80 bg-slate-50/84 p-4">
                    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                      <div>
                        <p className="text-base font-bold tracking-tight text-slate-950">{activityLabel(item)}</p>
                        <p className="mt-2 text-sm leading-7 text-slate-600">{item.note || "No extra note supplied for this action."}</p>
                      </div>
                      <div className="text-right">
                        <Pill tone={item.status === "success" ? "success" : "warning"}>{item.status}</Pill>
                        <p className="mt-2 text-xs text-slate-500">{formatTimestamp(item.executed_at || item.created_at || "")}</p>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState title="No recent activity" description="Run a backend action such as a campaign, import, or lead update to populate this feed." />
              )}
            </div>
          </SurfaceCard>
        </div>
      ) : null}
    </AppShell>
  );
}
