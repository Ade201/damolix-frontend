"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  BrainCircuit,
  Download,
  RefreshCcw,
  Wallet,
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

import { apiUrl, fetchJson } from "@/lib/api";
import {
  getStoredToken,
  getStoredSession,
} from "@/lib/auth";

type Payload = any;

const RANGE_OPTIONS = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "1y", label: "Last year" },
];

function formatDate(value?: string | null) {
  if (!value) return "Not available";
  return new Date(value).toLocaleString();
}

function formatMoney(amount: number, currency?: string | null) {
  if (!currency) return "Not available";

  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
  }).format((amount || 0) / 100);
}

export default function AnalyticsPage() {
  const { showToast } = useToast();

  const session = getStoredSession();
  const isPlatformAdmin =
    session?.user?.role === "platform_admin";

  const [data, setData] =
    useState<Payload | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [range, setRange] =
    useState("30d");

  const [error, setError] =
    useState<string | null>(null);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    params.set("range", range);
    return params.toString();
  }, [range]);

  async function loadAnalytics(
    mode: "initial" | "refresh" = "initial"
  ) {
    if (mode === "initial") setLoading(true);
    else setRefreshing(true);

    try {
      const payload =
        await fetchJson<Payload>(
          `/analytics/overview?${queryString}`
        );

      setData(payload);
      setError(null);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Analytics failed to load.";

      setError(message);

      showToast({
        tone: "error",
        title: "Analytics failed",
        description: message,
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadAnalytics("initial");
  }, [queryString]);

  async function exportReport(format: "csv" | "json") {
    try {
      const token = getStoredToken();

      const response = await fetch(
        apiUrl(
          `/analytics/export?${queryString}&format=${format}`
        ),
        {
          credentials: "include",
          headers: token
            ? {
                Authorization: `Bearer ${token}`,
              }
            : {},
        }
      );

      if (!response.ok)
        throw new Error("Export failed");

      const blob =
        await response.blob();

      const url =
        window.URL.createObjectURL(blob);

      const a =
        document.createElement("a");

      a.href = url;

      a.download = `analytics-${new Date()
        .toISOString()
        .slice(0, 10)}.${format}`;

      a.click();

      window.URL.revokeObjectURL(url);

      showToast({
        tone: "success",
        title: "Report exported",
      });
    } catch (err: any) {
      showToast({
        tone: "error",
        title: "Export failed",
        description: err.message,
      });
    }
  }

  return (
    <AppShell
      title="Analytics"
      subtitle="Campaign performance insights across your workspace."
      actions={
        <div className="flex gap-3 flex-wrap">
          <ToolbarButton
            tone="secondary"
            icon={Download}
            onClick={() =>
              exportReport("csv")
            }
          >
            Export CSV
          </ToolbarButton>

          <ToolbarButton
            tone="secondary"
            icon={Download}
            onClick={() =>
              exportReport("json")
            }
          >
            Export JSON
          </ToolbarButton>

          <ToolbarButton
            icon={RefreshCcw}
            disabled={refreshing}
            onClick={() =>
              loadAnalytics("refresh")
            }
          >
            Refresh
          </ToolbarButton>
        </div>
      }
    >
      {loading && !data ? (
        <PageSkeleton cards={5} />
      ) : data ? (
        <div className="space-y-6">

          {/* PRIMARY KPI STRIP */}

          <div className="grid gap-4 md:grid-cols-4 xl:grid-cols-5">
            <MetricTile
              label="Campaigns"
              value={data.summary.campaigns}
              icon={BarChart3}
            />

            <MetricTile
              label="Leads"
              value={data.summary.leads}
            />

            <MetricTile
              label="Replies"
              value={data.summary.replied}
            />

            <MetricTile
              label="Today actions"
              value={data.summary.todayActions}
            />

            <MetricTile
              label="Response rate"
              value={`${data.leadResponse.response_rate}%`}
            />
          </div>

          {/* CAMPAIGN PERFORMANCE */}

          <SurfaceCard className="p-6">
            <ShellSection
              eyebrow="Campaign insights"
              title="Top performing campaigns"
            />

            <div className="mt-5 space-y-3">
              {data.campaignPerformance
                ?.slice(0, 8)
                ?.map((campaign: any) => (
                  <div
                    key={campaign.id}
                    className="rounded-xl border bg-white p-4"
                  >
                    <div className="flex justify-between">
                      <div>
                        <p className="font-semibold">
                          {campaign.name}
                        </p>

                        <p className="text-xs text-slate-500">
                          {campaign.platform}
                        </p>
                      </div>

                      <Pill tone="dark">
                        {campaign.response_rate}%
                      </Pill>
                    </div>
                  </div>
                ))}
            </div>
          </SurfaceCard>

          {/* ADMIN-ONLY BLOCK */}

          {isPlatformAdmin && (
            <div className="grid gap-6 xl:grid-cols-2">

              <SurfaceCard className="p-6">
                <ShellSection
                  eyebrow="AI usage"
                  title="Assistant activity"
                />

                <MetricTile
                  label="Requests"
                  value={data.aiUsage.total_requests}
                  icon={BrainCircuit}
                />
              </SurfaceCard>

              <SurfaceCard className="p-6">
                <ShellSection
                  eyebrow="Billing"
                  title="Revenue snapshot"
                />

                <MetricTile
                  label="Recognized revenue"
                  value={formatMoney(
                    data.billingStats
                      .recognized_revenue_minor,
                    data.billingStats.currency
                  )}
                  icon={Wallet}
                />
              </SurfaceCard>

            </div>
          )}

        </div>
      ) : (
        <EmptyState
          title="No analytics yet"
          description="Run campaigns to populate workspace analytics."
        />
      )}
    </AppShell>
  );
}
