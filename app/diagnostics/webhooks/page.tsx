"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import {
  CheckCircle2,
  TriangleAlert,
  XCircle,
  Activity,
  RefreshCcw,
} from "lucide-react";

import AppShell from "@/components/AppShell";

import {
  EmptyState,
  InlineLoading,
  PageSkeleton,
} from "@/components/ui/Feedback";

import { fetchJson } from "@/lib/api";
import { getStoredSession } from "@/lib/auth";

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

function statusIcon(status: string) {
  if (status === "success")
    return (
      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
    );

  if (status === "failed")
    return (
      <XCircle className="h-4 w-4 text-rose-600" />
    );

  return (
    <TriangleAlert className="h-4 w-4 text-amber-500" />
  );
}

export default function WebhookDiagnosticsPage() {
  const router = useRouter();

  const [authorized, setAuthorized] = useState(false);

  const [events, setEvents] = useState<
    DiagnosticEvent[]
  >([]);

  const [platform, setPlatform] =
    useState("");

  const [query, setQuery] =
    useState("");

  const [loading, setLoading] =
    useState(true);

  const [applying, setApplying] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  /*
   ADMIN ACCESS GUARD
  */

  useEffect(() => {
    const session = getStoredSession();

    if (!session) {
      router.replace("/auth");
      return;
    }

    if (session.user.role !== "platform_admin") {
      router.replace("/dashboard");
      return;
    }

    setAuthorized(true);
  }, [router]);

  /*
   LOAD EVENTS
  */

  async function loadEvents(
    nextPlatform = platform,
    nextQuery = query
  ) {
    if (!loading) setApplying(true);

    const params =
      new URLSearchParams();

    if (nextPlatform)
      params.set(
        "platform",
        nextPlatform
      );

    if (nextQuery)
      params.set("query", nextQuery);

    const payload =
      await fetchJson<DiagnosticsPayload>(
        `/integrations/meta/diagnostics${
          params.toString()
            ? `?${params.toString()}`
            : ""
        }`
      );

    setEvents(payload.events);

    setLoading(false);
    setApplying(false);
  }

  useEffect(() => {
    if (!authorized) return;

    loadEvents().catch((err) => {
      setError(err.message);
      setLoading(false);
    });
  }, [authorized]);

  const subtitle = useMemo(
    () =>
      "Monitor webhook delivery health, parsing status, and processing outcomes across connected providers.",
    []
  );

  const successCount =
    events.filter(
      (e) =>
        e.processing_status ===
        "success"
    ).length;

  const failureCount =
    events.filter(
      (e) =>
        e.processing_status ===
        "failed"
    ).length;

  /*
   PREVENT RENDER BEFORE AUTH CHECK
  */

  if (!authorized) {
    return (
      <div className="min-h-screen p-6">
        <PageSkeleton cards={3} />
      </div>
    );
  }

  return (
    <AppShell
      title="Webhook Diagnostics"
      subtitle={subtitle}
      actions={
        <button
          onClick={() =>
            loadEvents().catch((e) =>
              setError(e.message)
            )
          }
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white"
        >
          <RefreshCcw size={16} />
          Refresh
        </button>
      }
    >
      {!loading && (
        <div className="mb-6 flex items-center gap-6 rounded-2xl border bg-white px-6 py-4 shadow-sm">
          <Activity className="h-5 w-5 text-slate-700" />

          <div className="text-sm">
            <strong>
              {events.length}
            </strong>{" "}
            recent events
          </div>

          <div className="text-sm text-emerald-600">
            {successCount} successful
          </div>

          <div className="text-sm text-rose-600">
            {failureCount} failed
          </div>
        </div>
      )}

      {error && (
        <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-600">
          {error}
        </div>
      )}

      {loading ? (
        <PageSkeleton cards={2} />
      ) : (
        <section className="rounded-2xl border bg-white p-6 shadow-sm">
          <div className="grid gap-3 md:grid-cols-[220px_1fr_auto]">
            <select
              className="rounded-xl border px-4 py-3"
              value={platform}
              onChange={(e) =>
                setPlatform(
                  e.target.value
                )
              }
            >
              <option value="">
                All platforms
              </option>

              <option value="whatsapp">
                WhatsApp
              </option>

              <option value="instagram">
                Instagram
              </option>

              <option value="facebook">
                Facebook
              </option>

              <option value="threads">
                Threads
              </option>

              <option value="meta">
                Verification
              </option>
            </select>

            <input
              placeholder="Search event type, account ID, or error message"
              className="rounded-xl border px-4 py-3"
              value={query}
              onChange={(e) =>
                setQuery(
                  e.target.value
                )
              }
            />

            <button
              onClick={() =>
                loadEvents(
                  platform,
                  query
                ).catch((e) =>
                  setError(
                    e.message
                  )
                )
              }
              className="rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white"
            >
              {applying
                ? "Applying…"
                : "Apply"}
            </button>
          </div>

          {applying && (
            <div className="mt-4">
              <InlineLoading label="Refreshing webhook diagnostics" />
            </div>
          )}

          <div className="mt-6 hidden overflow-x-auto md:block">
            <table className="min-w-full divide-y text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
                  <th className="pb-3">
                    Platform
                  </th>

                  <th className="pb-3">
                    Event
                  </th>

                  <th className="pb-3">
                    Received
                  </th>

                  <th className="pb-3">
                    Status
                  </th>

                  <th className="pb-3">
                    Error
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y">
                {events.length ? (
                  events.map(
                    (event) => (
                      <tr
                        key={
                          event.id
                        }
                      >
                        <td className="py-4 font-semibold">
                          {
                            event.platform
                          }
                        </td>

                        <td className="py-4 text-slate-600">
                          {
                            event.event_type
                          }
                        </td>

                        <td className="py-4 text-slate-600">
                          {formatDate(
                            event.received_at
                          )}
                        </td>

                        <td className="py-4 flex items-center gap-2">
                          {statusIcon(
                            event.processing_status
                          )}

                          {
                            event.processing_status
                          }
                        </td>

                        <td className="py-4 text-slate-600">
                          {event.error_summary ||
                            "—"}
                        </td>
                      </tr>
                    )
                  )
                ) : (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-8 text-center text-slate-500"
                    >
                      No webhook activity found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-6 space-y-3 md:hidden">
            {events.length ? (
              events.map(
                (event) => (
                  <div
                    key={
                      event.id
                    }
                    className="rounded-xl bg-slate-50 p-4"
                  >
                    <div className="flex justify-between">
                      <strong>
                        {
                          event.platform
                        }
                      </strong>

                      {statusIcon(
                        event.processing_status
                      )}
                    </div>

                    <div className="mt-2 text-sm text-slate-600">
                      {
                        event.event_type
                      }
                    </div>

                    <div className="mt-1 text-xs text-slate-500">
                      {formatDate(
                        event.received_at
                      )}
                    </div>

                    {event.error_summary && (
                      <div className="mt-2 text-xs text-rose-600">
                        {
                          event.error_summary
                        }
                      </div>
                    )}
                  </div>
                )
              )
            ) : (
              <EmptyState
                title="No webhook events yet"
                description="Webhook deliveries will appear here once integrations begin sending events."
              />
            )}
          </div>
        </section>
      )}
    </AppShell>
  );
}