"use client";

import { useEffect, useMemo, useState } from "react";
import AppShell from "@/components/AppShell";
import { fetchJson } from "@/lib/api";
import { EmptyState, InlineLoading, PageSkeleton } from "@/components/ui/Feedback";

type DiagnosticEvent = {
  id: number;
  platform: string;
  event_type: string;
  external_account_id: string | null;
  status: string;
  parse_status: string;
  processing_status: string;
  error_summary: string | null;
  received_at: string;
};

type DiagnosticsPayload = {
  events: DiagnosticEvent[];
};

function formatDate(value: string) {
  return new Date(value).toLocaleString();
}

export default function WebhookDiagnosticsPage() {
  const [events, setEvents] = useState<DiagnosticEvent[]>([]);
  const [platform, setPlatform] = useState("");
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);

  async function loadEvents(nextPlatform = platform, nextQuery = query) {
    if (loading) {
      setLoading(true);
    } else {
      setApplying(true);
    }
    const params = new URLSearchParams();
    if (nextPlatform) params.set("platform", nextPlatform);
    if (nextQuery) params.set("query", nextQuery);
    const payload = await fetchJson<DiagnosticsPayload>(`/integrations/meta/diagnostics${params.toString() ? `?${params.toString()}` : ""}`);
    setEvents(payload.events);
    setLoading(false);
    setApplying(false);
  }

  useEffect(() => {
    loadEvents().catch((loadError) => {
      setError(loadError.message);
      setLoading(false);
      setApplying(false);
    });
  }, []);

  const subtitle = useMemo(
    () => "Recent Meta webhook deliveries with parse state, processing state, and searchable support context.",
    [],
  );

  return (
    <AppShell title="Webhook Diagnostics" subtitle={subtitle}>
      {error ? <div className="mb-6 rounded-3xl border border-rose-200 bg-rose-50 p-4 text-rose-700">{error}</div> : null}

      {loading ? <PageSkeleton cards={2} /> : null}
      {!loading ? <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
        <div className="grid gap-3 md:grid-cols-[220px_1fr_auto]">
          <select
            className="rounded-2xl border border-slate-200 px-4 py-3"
            value={platform}
            onChange={(event) => setPlatform(event.target.value)}
          >
            <option value="">All platforms</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="instagram">Instagram</option>
            <option value="facebook">Facebook</option>
            <option value="threads">Threads</option>
            <option value="meta">Meta verification</option>
          </select>
          <input
            className="rounded-2xl border border-slate-200 px-4 py-3"
            placeholder="Search by event type, account ID, or error summary"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <button
            type="button"
            onClick={() => loadEvents(platform, query).catch((loadError) => {
              setError(loadError.message);
              setApplying(false);
            })}
            className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white"
          >
            {applying ? "Applying…" : "Apply"}
          </button>
        </div>
        {applying ? <div className="mt-4"><InlineLoading label="Refreshing webhook diagnostics" /></div> : null}

        <div className="mt-6 hidden overflow-x-auto md:block">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-[0.18em] text-slate-500">
                <th className="pb-3 pr-4">Platform</th>
                <th className="pb-3 pr-4">Event Type</th>
                <th className="pb-3 pr-4">Account ID</th>
                <th className="pb-3 pr-4">Received</th>
                <th className="pb-3 pr-4">Parse</th>
                <th className="pb-3 pr-4">Processing</th>
                <th className="pb-3">Error Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {events.length ? (
                events.map((event) => (
                  <tr key={event.id} className="align-top">
                    <td className="py-4 pr-4 font-semibold text-slate-900">{event.platform}</td>
                    <td className="py-4 pr-4 text-slate-600">{event.event_type}</td>
                    <td className="py-4 pr-4 text-slate-600">{event.external_account_id || "n/a"}</td>
                    <td className="py-4 pr-4 text-slate-600">{formatDate(event.received_at)}</td>
                    <td className="py-4 pr-4 text-slate-600">{event.parse_status}</td>
                    <td className="py-4 pr-4 text-slate-600">{event.processing_status}</td>
                    <td className="py-4 text-slate-600">{event.error_summary || "None"}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    No webhook events found for the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="mt-6 space-y-3 md:hidden">
          {events.length ? events.map((event) => (
            <div key={event.id} className="rounded-2xl bg-slate-50 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold capitalize text-slate-900">{event.platform}</p>
                  <p className="mt-1 text-sm text-slate-600">{event.event_type}</p>
                </div>
                <div className="rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-slate-700">
                  {event.processing_status}
                </div>
              </div>
              <div className="mt-3 grid gap-2 text-sm text-slate-600">
                <p>Account: {event.external_account_id || "n/a"}</p>
                <p>Received: {formatDate(event.received_at)}</p>
                <p>Parse: {event.parse_status}</p>
                <p>Error: {event.error_summary || "None"}</p>
              </div>
            </div>
          )) : (
            <EmptyState title="No webhook events found" description="Try changing the platform or search filters to inspect a different slice of webhook traffic." />
          )}
        </div>
      </section> : null}
    </AppShell>
  );
}
