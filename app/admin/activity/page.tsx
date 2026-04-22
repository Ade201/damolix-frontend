"use client";

import { useEffect, useMemo, useState } from "react";
import { RefreshCcw, ShieldAlert } from "lucide-react";
import AppShell from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import { EmptyState, PageSkeleton } from "@/components/ui/Feedback";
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
  metadata?: Record<string, unknown>;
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

function SummaryCard({ label, value, tone }: { label: string; value: number; tone?: string }) {
  return (
    <div className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-500">{label}</p>
      <p className={`mt-3 text-3xl font-black ${tone || "text-slate-950"}`}>{value}</p>
    </div>
  );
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
      actions={(
        <button
          type="button"
          onClick={() => load("refresh")}
          disabled={refreshing}
          className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCcw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          {refreshing ? "Refreshing…" : "Refresh"}
        </button>
      )}
    >
      {error ? <div className="mb-6 rounded-3xl border border-rose-200 bg-rose-50 p-4 text-rose-700">{error}</div> : null}

      <div className="mb-6 grid gap-4 rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2 xl:grid-cols-4">
        <label className="grid gap-2">
          <span className="text-sm font-semibold text-slate-700">Category</span>
          <select className="rounded-2xl border border-slate-200 px-4 py-3" value={category} onChange={(event) => setCategory(event.target.value)}>
            {CATEGORY_OPTIONS.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="grid gap-2">
          <span className="text-sm font-semibold text-slate-700">Status</span>
          <select className="rounded-2xl border border-slate-200 px-4 py-3" value={status} onChange={(event) => setStatus(event.target.value)}>
            {STATUS_OPTIONS.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="grid gap-2 sm:col-span-2">
          <span className="text-sm font-semibold text-slate-700">Search</span>
          <input className="rounded-2xl border border-slate-200 px-4 py-3" placeholder="Search note, actor, email, or action…" value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
      </div>

      {loading && !data ? (
        <PageSkeleton cards={5} />
      ) : data ? (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            <SummaryCard label="Total Events" value={data.summary.total} />
            <SummaryCard label="Suspicious" value={data.summary.suspicious} tone="text-rose-600" />
            <SummaryCard label="Failed Actions" value={data.summary.failures} tone="text-amber-600" />
            <SummaryCard label="Logins" value={data.summary.logins} />
            <SummaryCard label="Billing" value={data.summary.billing} />
          </div>

          <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-black text-slate-900">Workspace Activity Feed</h2>
                <p className="mt-2 text-sm text-slate-600">Role: {data.role}. Important actions are captured from backend history, imports, invoices, login tracking, and suspicious-event detection.</p>
              </div>
            </div>
            <div className="mt-5 space-y-3">
              {data.items.length ? data.items.map((item) => (
                <div key={item.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-slate-900">{item.title}</p>
                        <span className="rounded-full bg-slate-200 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-700">{item.category}</span>
                        <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] ${item.severity === "high" ? "bg-rose-100 text-rose-700" : item.severity === "medium" ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"}`}>{item.severity}</span>
                      </div>
                      <p className="mt-2 text-sm text-slate-600">{item.note || "No note recorded."}</p>
                      <p className="mt-2 text-xs uppercase tracking-[0.16em] text-slate-500">
                        {item.action_type} • {item.source} • {item.status}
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
          </section>
        </div>
      ) : null}
    </AppShell>
  );
}
