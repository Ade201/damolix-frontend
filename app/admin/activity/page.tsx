"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, RefreshCcw, ShieldAlert, ShieldCheck } from "lucide-react";
import AppShell from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import { EmptyState, PageSkeleton } from "@/components/ui/Feedback";
import { MetricTile, Pill, ShellSection, SurfaceCard, ToolbarButton } from "@/components/ui/DamolixPrimitives";
import { fetchJson } from "@/lib/api";

type AdminSummary = {
  total: number;
  suspicious: number;
  logins: number;
  invites: number;
  billing: number;
  imports: number;
  deletes: number;
  changes: number;
  failures: number;
  by_category: Record<string, number>;
};

type AdminItem = {
  id: string;
  source: string;
  category: string;
  action_type: string;
  title: string;
  note: string | null;
  created_at: string;
  status: string;
  severity: string;
  actor_name: string | null;
  actor_email: string | null;
  subject_email?: string | null;
};

type Payload = {
  success?: boolean;
  role: string;
  filters: { category: string; status: string; query: string; limit: number };
  summary: AdminSummary;
  items: AdminItem[];
};

const CATEGORY_OPTIONS = ["all", "audit", "login", "invite", "billing", "import", "delete", "change", "suspicious"];
const STATUS_OPTIONS = ["all", "success", "pending", "failed_invalid", "failed_unverified", "paid", "open", "rejected", "accepted", "revoked", "canceled"];

function formatDate(value: string) {
  return new Date(value).toLocaleString();
}

function severityTone(severity: string) {
  if (severity === "high") return "danger" as const;
  if (severity === "medium") return "warning" as const;
  return "success" as const;
}

export default function AdminActivityPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<Payload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [query, setQuery] = useState("");

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    params.set("category", category);
    params.set("status", status);
    if (query) params.set("query", query);
    params.set("limit", "150");
    return params.toString();
  }, [category, query, status]);

  async function load(mode: "initial" | "refresh" = "initial") {
    if (mode === "initial") setLoading(true);
    else setRefreshing(true);
    try {
      const payload = await fetchJson<Payload>(`/admin/activity?${queryString}`);
      setData(payload);
      setError(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load admin activity.";
      setError(message);
      showToast({ tone: "error", title: "Admin activity failed to load", description: message });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    load("initial");
  }, [queryString]);

  return (
    <AppShell
      title="Admin Activity"
      subtitle="Trace login history, invites, billing events, imports, deletions, settings changes, and suspicious activity from the live backend."
      actions={<ToolbarButton type="button" onClick={() => load("refresh")} disabled={refreshing} icon={RefreshCcw}>{refreshing ? "Refreshing..." : "Refresh"}</ToolbarButton>}
    >
      {error ? <div className="mb-6 rounded-[1.6rem] border border-rose-200/80 bg-rose-50/95 p-4 text-rose-700">{error}</div> : null}

      <SurfaceCard className="mb-6 p-5">
        <ShellSection
          eyebrow="Admin filters"
          title="Investigate platform actions with precise cuts"
          description="Filter the audit stream by category, status, and free text without leaving the control center."
        />
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-slate-700">Category</span>
            <select className="rounded-[1.15rem] border border-slate-200/80 bg-white/90 px-4 py-3" value={category} onChange={(event) => setCategory(event.target.value)}>
              {CATEGORY_OPTIONS.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-slate-700">Status</span>
            <select className="rounded-[1.15rem] border border-slate-200/80 bg-white/90 px-4 py-3" value={status} onChange={(event) => setStatus(event.target.value)}>
              {STATUS_OPTIONS.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label className="grid gap-2 sm:col-span-2">
            <span className="text-sm font-semibold text-slate-700">Search</span>
            <input
              className="rounded-[1.15rem] border border-slate-200/80 bg-white/90 px-4 py-3"
              placeholder="Search note, actor, email, or action..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        </div>
      </SurfaceCard>

      {loading && !data ? (
        <PageSkeleton cards={5} />
      ) : data ? (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            <MetricTile label="Total events" value={data.summary.total} note="Full audit volume" icon={ShieldCheck} />
            <MetricTile label="Suspicious" value={data.summary.suspicious} note="Needs review" icon={AlertTriangle} accent="amber" />
            <MetricTile label="Failures" value={data.summary.failures} note="Action errors surfaced" icon={ShieldAlert} accent="violet" />
            <MetricTile label="Logins" value={data.summary.logins} note="Authentication history" accent="mint" />
            <MetricTile label="Billing" value={data.summary.billing} note="Commercial events" accent="slate" />
          </div>

          <SurfaceCard className="p-6">
            <ShellSection
              eyebrow="Audit stream"
              title="Workspace Activity Feed"
              description={`Role: ${data.role}. Important actions are captured from backend history, imports, invoices, login tracking, and suspicious-event detection.`}
              actions={<Pill tone="dark">{data.items.length} records</Pill>}
            />
            <div className="mt-5 space-y-3">
              {data.items.length ? data.items.map((item) => (
                <div key={item.id} className="rounded-[1.5rem] border border-slate-200/80 bg-white/85 p-4 shadow-[0_24px_60px_-42px_rgba(15,23,42,0.35)]">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-slate-900">{item.title}</p>
                        <Pill>{item.category}</Pill>
                        <Pill tone={severityTone(item.severity)}>{item.severity}</Pill>
                      </div>
                      <p className="mt-2 text-sm text-slate-600">{item.note || "No note recorded."}</p>
                      <p className="mt-2 text-xs uppercase tracking-[0.16em] text-slate-500">
                        {item.action_type} · {item.source} · {item.status}
                      </p>
                    </div>
                    <div className="text-sm text-slate-500 lg:text-right">
                      <p>{item.actor_name || item.actor_email || item.subject_email || "System"}</p>
                      <p className="mt-1">{formatDate(item.created_at)}</p>
                    </div>
                  </div>
                </div>
              )) : (
                <EmptyState
                  title="No admin activity found"
                  description="Adjust the filters or generate more workspace activity to populate the audit stream."
                  icon={ShieldAlert}
                />
              )}
            </div>
          </SurfaceCard>
        </div>
      ) : null}
    </AppShell>
  );
}
