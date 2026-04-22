"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, RefreshCcw } from "lucide-react";
import AppShell from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import { EmptyState, PageSkeleton } from "@/components/ui/Feedback";
import { apiUrl, fetchJson } from "@/lib/api";
import { getStoredToken } from "@/lib/auth";

type AnalyticsReport = {
  filters: { range: string; from: string | null; to: string | null };
  generated_at: string;
  summary: {
    campaigns: number;
    activeCampaigns: number;
    pausedCampaigns: number;
    draftCampaigns: number;
    leads: number;
    replied: number;
    ignored: number;
    todayActions: number;
    engagementRate: number;
    ignoreRate: number;
    activeRate: number;
  };
  leadResponse: {
    total_leads: number;
    replied_leads: number;
    ignored_leads: number;
    response_rate: number;
    ignore_rate: number;
  };
  platformBreakdown: Array<{
    platform: string;
    actions: number;
    successful_actions: number;
    failed_actions: number;
    response_rate: number;
    campaigns: number;
  }>;
  analytics: {
    dailyActivity: Array<{ day: string; actions: number; failed: number }>;
  };
  campaignPerformance: Array<{
    id: number;
    name: string;
    platform: string;
    status: string;
    total_actions: number;
    successful_actions: number;
    failed_actions: number;
    attached_leads: number;
    replied_leads: number;
    response_rate: number;
  }>;
  importStats: {
    total_imports: number;
    total_rows: number;
    inserted_rows: number;
    updated_rows: number;
    attached_rows: number;
    skipped_rows: number;
    latest_import_at: string | null;
  };
  aiUsage: {
    total_requests: number;
    successful_requests: number;
    fallback_requests: number;
    failed_requests: number;
    by_feature: Array<{
      feature_key: string;
      requests: number;
      fallback_requests: number;
      successful_requests: number;
    }>;
  };
  billingStats: {
    plan_label: string | null;
    status: string | null;
    currency: string | null;
    amount_minor: number;
    invoice_count: number;
    paid_invoices: number;
    open_invoices: number;
    recognized_revenue_minor: number;
    latest_invoice_at: string | null;
  };
};

type Payload = AnalyticsReport & {
  success?: boolean;
};

const RANGE_OPTIONS = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "1y", label: "Last year" },
];

function formatDate(value: string | null | undefined, empty = "Not available") {
  if (!value) return empty;
  return new Date(value).toLocaleString();
}

function formatMoney(amountMinor: number, currency: string | null) {
  if (!currency) return "Not available";
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format((amountMinor || 0) / 100);
}

function MetricCard({ label, value, note }: { label: string; value: string | number; note?: string }) {
  return (
    <div className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-500">{label}</p>
      <p className="mt-3 text-3xl font-black text-slate-950">{value}</p>
      {note ? <p className="mt-2 text-sm text-slate-500">{note}</p> : null}
    </div>
  );
}

function HorizontalBars({
  items,
  valueKey,
  labelKey,
  tone = "bg-sky-500",
}: {
  items: Array<Record<string, string | number>>;
  valueKey: string;
  labelKey: string;
  tone?: string;
}) {
  const max = Math.max(...items.map((item) => Number(item[valueKey] || 0)), 1);
  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <div key={`${String(item[labelKey])}-${index}`} className="rounded-2xl bg-slate-50 p-4">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="font-semibold capitalize text-slate-900">{String(item[labelKey]).replace(/_/g, " ")}</span>
            <span className="text-slate-600">{Number(item[valueKey] || 0)}</span>
          </div>
          <div className="mt-3 h-2.5 rounded-full bg-slate-200">
            <div className={`h-2.5 rounded-full ${tone}`} style={{ width: `${(Number(item[valueKey] || 0) / max) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function AnalyticsPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState("30d");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const queryString = useMemo(() => {
    const query = new URLSearchParams();
    if (range) query.set("range", range);
    if (from) query.set("from", from);
    if (to) query.set("to", to);
    return query.toString();
  }, [from, range, to]);

  const hasReportData = useMemo(() => {
    if (!data) return false;
    return Boolean(
      data.summary.campaigns ||
      data.summary.leads ||
      data.campaignPerformance.length ||
      data.platformBreakdown.length ||
      data.analytics.dailyActivity.length ||
      data.aiUsage.total_requests ||
      data.importStats.total_imports ||
      data.billingStats.invoice_count,
    );
  }, [data]);

  async function loadAnalytics(mode: "initial" | "refresh" = "initial") {
    if (mode === "initial") setLoading(true);
    else setRefreshing(true);
    try {
      const payload = await fetchJson<Payload>(`/analytics/overview?${queryString}`);
      setData(payload);
      setError(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Analytics failed to load.";
      setError(message);
      showToast({ tone: "error", title: "Analytics failed to load", description: message });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadAnalytics("initial");
  }, [queryString]);

  async function exportReport(format: "json" | "csv") {
    const token = getStoredToken();
    const response = await fetch(apiUrl(`/analytics/export?${queryString}&format=${format}`), {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!response.ok) {
      throw new Error(`Export failed with status ${response.status}`);
    }
    const blob = await response.blob();
    const objectUrl = window.URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = `damolix-analytics-${new Date().toISOString().slice(0, 10)}.${format}`;
    anchor.click();
    window.URL.revokeObjectURL(objectUrl);
    showToast({ tone: "success", title: "Report exported", description: `Downloaded ${format.toUpperCase()} report.` });
  }

  return (
    <AppShell
      title="Analytics"
      subtitle="Campaign performance, response rates, platform performance, import activity, AI usage, billing, and exportable reporting from live backend state."
      actions={
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => exportReport("csv").catch((err) => showToast({ tone: "error", title: "Export failed", description: err.message }))}
            className="inline-flex items-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => exportReport("json").catch((err) => showToast({ tone: "error", title: "Export failed", description: err.message }))}
            className="inline-flex items-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700"
          >
            <Download className="h-4 w-4" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => loadAnalytics("refresh")}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white"
          >
            <RefreshCcw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      }
    >
      {error ? <div className="mb-4 rounded-3xl border border-rose-200 bg-rose-50 p-4 text-rose-700">{error}</div> : null}

      <div className="mb-6 grid gap-4 rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2 xl:grid-cols-4">
        <label className="grid gap-2">
          <span className="text-sm font-semibold text-slate-700">Range</span>
          <select className="rounded-2xl border border-slate-200 px-4 py-3" value={range} onChange={(event) => setRange(event.target.value)}>
            {RANGE_OPTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
        <label className="grid gap-2">
          <span className="text-sm font-semibold text-slate-700">From</span>
          <input type="date" className="rounded-2xl border border-slate-200 px-4 py-3" value={from} onChange={(event) => setFrom(event.target.value)} />
        </label>
        <label className="grid gap-2">
          <span className="text-sm font-semibold text-slate-700">To</span>
          <input type="date" className="rounded-2xl border border-slate-200 px-4 py-3" value={to} onChange={(event) => setTo(event.target.value)} />
        </label>
        <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
          Generated {formatDate(data?.generated_at, "Pending")}<br />
          Active filter {data?.filters.range || range}
        </div>
      </div>

      {loading && !data ? (
        <PageSkeleton cards={5} />
      ) : data ? (
        hasReportData ? (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            <MetricCard label="Campaigns" value={data.summary.campaigns} note={`${data.summary.activeCampaigns} active`} />
            <MetricCard label="Leads" value={data.summary.leads} note={`${data.summary.replied} replied`} />
            <MetricCard label="Response Rate" value={`${data.leadResponse.response_rate}%`} note={`${data.leadResponse.replied_leads}/${data.leadResponse.total_leads} leads replied`} />
            <MetricCard label="Imports" value={data.importStats.total_imports} note={`${data.importStats.total_rows} rows processed`} />
            <MetricCard label="AI Requests" value={data.aiUsage.total_requests} note={`${data.aiUsage.fallback_requests} fallback requests`} />
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
            <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-black text-slate-900">Campaign Performance</h2>
              <p className="mt-2 text-sm text-slate-600">Actions, failures, attached leads, and response rates are computed on the backend.</p>
              <div className="mt-5 space-y-3">
                {data.campaignPerformance.slice(0, 8).map((campaign) => (
                  <div key={campaign.id} className="rounded-2xl bg-slate-50 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-slate-900">{campaign.name}</p>
                        <p className="mt-1 text-sm text-slate-600">
                          {campaign.platform} • {campaign.status} • {campaign.total_actions} actions
                        </p>
                      </div>
                      <div className="text-right text-sm text-slate-600">
                        <p>{campaign.successful_actions} successful</p>
                        <p>{campaign.failed_actions} failed</p>
                        <p>{campaign.response_rate}% response rate</p>
                      </div>
                    </div>
                    <div className="mt-3 h-2.5 rounded-full bg-slate-200">
                      <div className="h-2.5 rounded-full bg-emerald-500" style={{ width: `${Math.min(100, campaign.response_rate || 2)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-black text-slate-900">Platform Performance</h2>
              <p className="mt-2 text-sm text-slate-600">Action counts and response rates by platform from live activity and lead state.</p>
              <div className="mt-5">
                <HorizontalBars items={data.platformBreakdown as Array<Record<string, string | number>>} valueKey="actions" labelKey="platform" />
              </div>
            </section>
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-black text-slate-900">Lead Response</h2>
              <div className="mt-5 space-y-3 text-sm text-slate-600">
                <div className="rounded-2xl bg-slate-50 p-4">Response rate: <span className="font-semibold text-slate-900">{data.leadResponse.response_rate}%</span></div>
                <div className="rounded-2xl bg-slate-50 p-4">Ignore rate: <span className="font-semibold text-slate-900">{data.leadResponse.ignore_rate}%</span></div>
                <div className="rounded-2xl bg-slate-50 p-4">Replied leads: <span className="font-semibold text-slate-900">{data.leadResponse.replied_leads}</span></div>
                <div className="rounded-2xl bg-slate-50 p-4">Ignored leads: <span className="font-semibold text-slate-900">{data.leadResponse.ignored_leads}</span></div>
              </div>
            </section>

            <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-black text-slate-900">Import Stats</h2>
              <div className="mt-5 space-y-3 text-sm text-slate-600">
                <div className="rounded-2xl bg-slate-50 p-4">Rows processed: <span className="font-semibold text-slate-900">{data.importStats.total_rows}</span></div>
                <div className="rounded-2xl bg-slate-50 p-4">Inserted: <span className="font-semibold text-slate-900">{data.importStats.inserted_rows}</span></div>
                <div className="rounded-2xl bg-slate-50 p-4">Updated: <span className="font-semibold text-slate-900">{data.importStats.updated_rows}</span></div>
                <div className="rounded-2xl bg-slate-50 p-4">Latest import: <span className="font-semibold text-slate-900">{formatDate(data.importStats.latest_import_at)}</span></div>
              </div>
            </section>

            <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-black text-slate-900">Billing Stats</h2>
              <div className="mt-5 space-y-3 text-sm text-slate-600">
                <div className="rounded-2xl bg-slate-50 p-4">Plan: <span className="font-semibold text-slate-900">{data.billingStats.plan_label || "None"}</span></div>
                <div className="rounded-2xl bg-slate-50 p-4">Status: <span className="font-semibold text-slate-900">{data.billingStats.status || "Unknown"}</span></div>
                <div className="rounded-2xl bg-slate-50 p-4">Revenue: <span className="font-semibold text-slate-900">{formatMoney(data.billingStats.recognized_revenue_minor, data.billingStats.currency)}</span></div>
                <div className="rounded-2xl bg-slate-50 p-4">Invoices: <span className="font-semibold text-slate-900">{data.billingStats.invoice_count}</span></div>
              </div>
            </section>
          </div>

          <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
            <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-black text-slate-900">AI Usage by Feature</h2>
              <div className="mt-5">
                <HorizontalBars items={data.aiUsage.by_feature as Array<Record<string, string | number>>} valueKey="requests" labelKey="feature_key" tone="bg-violet-500" />
              </div>
            </section>

            <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-black text-slate-900">Daily Activity</h2>
              <p className="mt-2 text-sm text-slate-600">Actions per day from filtered backend activity logs.</p>
              <div className="mt-5 space-y-3">
                {(data.analytics.dailyActivity || []).slice(-14).map((item) => (
                  <div key={item.day} className="rounded-2xl bg-slate-50 p-4">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="font-semibold text-slate-900">{item.day}</span>
                      <span className="text-slate-600">{item.actions} actions</span>
                    </div>
                    <div className="mt-3 h-2.5 rounded-full bg-slate-200">
                      <div className="h-2.5 rounded-full bg-sky-500" style={{ width: `${Math.min(100, item.actions * 8)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
        ) : (
          <EmptyState
            title="No analytics yet"
            description="Import leads, run campaigns, or connect billing and AI features to populate live reporting."
          />
        )
      ) : null}
    </AppShell>
  );
}
