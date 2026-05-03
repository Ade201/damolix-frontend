"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  MessageCircleReply,
  MousePointerClick,
  RefreshCcw,
  Target,
} from "lucide-react";

import AppShell from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import {
  EmptyState,
  PageSkeleton,
} from "@/components/ui/Feedback";

import {
  MetricTile,
  Pill,
  ShellSection,
  SurfaceCard,
  ToolbarButton,
} from "@/components/ui/DamolixPrimitives";

import { fetchJson } from "@/lib/api";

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
  recentActivity: any[];
  platformBreakdown: any[];
  topCampaigns: any[];
};

export default function DashboardPage() {
  const { showToast } = useToast();

  const [data, setData] =
    useState<DashboardPayload | null>(null);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const loadDashboard = useCallback(
    async (mode: "initial" | "refresh" = "initial") => {
      try {
        const payload =
          await fetchJson<DashboardPayload>(
            "/dashboard/overview"
          );

        setData(payload);

        if (mode === "refresh") {
          showToast({
            tone: "success",
            title: "Dashboard refreshed",
          });
        }
      } catch {
        showToast({
          tone: "error",
          title: "Dashboard refresh failed",
        });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    loadDashboard("initial");
  }, [loadDashboard]);

  const subtitle = useMemo(() => {
    if (!data?.syncedAt)
      return "Workspace overview";

    return `Synced ${new Date(
      data.syncedAt
    ).toLocaleString()}`;
  }, [data]);

  const hasCampaigns =
    (data?.summary.campaigns ?? 0) > 0;

  return (
    <AppShell
      title="Dashboard"
      subtitle={subtitle}
      actions={
        <ToolbarButton
          type="button"
          icon={RefreshCcw}
          disabled={refreshing}
          onClick={() => {
            setRefreshing(true);
            loadDashboard("refresh");
          }}
        >
          Refresh
        </ToolbarButton>
      }
    >
      {loading && !data ? (
        <PageSkeleton cards={6} />
      ) : data ? (
        <div className="space-y-8">

          {/* KPI STRIP */}

          <SurfaceCard>
            <ShellSection
              eyebrow="Campaign performance"
              title="Pipeline health"
              description="Live outreach activity across your workspace"
              actions={
                <Pill tone="dark">
                  {data.summary.activeCampaigns} active
                </Pill>
              }
            />

            <div className="mt-6 grid gap-4 md:grid-cols-4">
              <MetricTile
                label="Active campaigns"
                value={data.summary.activeCampaigns}
                icon={Target}
              />

              <MetricTile
                label="Leads attached"
                value={data.summary.leads}
                icon={Activity}
              />

              <MetricTile
                label="Replies received"
                value={data.summary.replied}
                icon={MessageCircleReply}
              />

              <MetricTile
                label="Tasks today"
                value={data.summary.todayActions}
                icon={MousePointerClick}
              />
            </div>
          </SurfaceCard>

          {/* ACTIVATION CARD */}

          {!hasCampaigns && (
            <SurfaceCard>
              <ShellSection
                eyebrow="Getting started"
                title="Create your first campaign"
                description="Campaigns let you send outreach sequences and track replies in one workspace."
              />

              <div className="mt-4">
                <ToolbarButton
                  type="button"
                  onClick={() =>
                    (window.location.href =
                      "/campaigns")
                  }
                >
                  Create campaign
                </ToolbarButton>
              </div>
            </SurfaceCard>
          )}

          {/* TOP CAMPAIGNS + PLATFORM BREAKDOWN */}

          {hasCampaigns && (
            <div className="grid gap-6 xl:grid-cols-[1.4fr_.8fr]">

              {/* TOP CAMPAIGNS */}

              <SurfaceCard>
                <ShellSection
                  eyebrow="Campaign performance"
                  title="Top campaigns"
                />

                <div className="mt-5 space-y-4">
                  {data.topCampaigns.length ? (
                    data.topCampaigns.map(
                      (campaign) => (
                        <div
                          key={campaign.id}
                          className="flex items-center justify-between rounded-lg border border-neutral-200 px-4 py-3"
                        >
                          <div>
                            <div className="font-medium">
                              {campaign.name}
                            </div>

                            <div className="text-xs text-neutral-500">
                              {campaign.platform} •{" "}
                              {campaign.status}
                            </div>
                          </div>

                          <div className="text-sm font-semibold">
                            {campaign.total_actions}
                          </div>
                        </div>
                      )
                    )
                  ) : (
                    <EmptyState
                      title="No campaign activity yet"
                      description="Launch your first campaign to begin tracking performance."
                    />
                  )}
                </div>
              </SurfaceCard>

              {/* PLATFORM DISTRIBUTION */}

              <SurfaceCard>
                <ShellSection
                  eyebrow="Execution channels"
                  title="Platform distribution"
                />

                <div className="mt-5 space-y-3">
                  {data.platformBreakdown.length ? (
                    data.platformBreakdown.map(
                      (item) => (
                        <div key={item.platform}>
                          <div className="flex justify-between text-sm">
                            <span>
                              {item.platform}
                            </span>

                            <span>
                              {item.count}
                            </span>
                          </div>

                          <div className="mt-1 h-2 rounded-full bg-neutral-200">
                            <div
                              className="h-2 rounded-full bg-indigo-500"
                              style={{
                                width: `${Math.min(
                                  item.count,
                                  100
                                )}%`,
                              }}
                            />
                          </div>
                        </div>
                      )
                    )
                  ) : (
                    <EmptyState
                      title="No channels active"
                      description="Connect a messaging platform to begin sending outreach."
                    />
                  )}
                </div>
              </SurfaceCard>
            </div>
          )}

          {/* RECENT ACTIVITY */}

          <SurfaceCard>
            <ShellSection
              eyebrow="Workspace events"
              title="Recent activity"
            />

            <div className="mt-5 space-y-3">
              {data.recentActivity.length ? (
                data.recentActivity.map(
                  (item) => (
                    <div
                      key={item.id}
                      className="flex justify-between border-b border-neutral-200 pb-3"
                    >
                      <div>
                        <div className="text-sm font-medium">
                          {item.action_type}
                        </div>

                        <div className="text-xs text-neutral-500">
                          {item.note}
                        </div>
                      </div>

                      <Pill
                        tone={
                          item.status === "success"
                            ? "success"
                            : "warning"
                        }
                      >
                        {item.status}
                      </Pill>
                    </div>
                  )
                )
              ) : (
                <EmptyState
                  title="No activity yet"
                  description="Execution events will appear here once campaigns start running."
                />
              )}
            </div>
          </SurfaceCard>

        </div>
      ) : null}
    </AppShell>
  );
}