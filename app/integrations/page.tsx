"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";

import {
  CheckCircle2,
  CircleOff,
  RefreshCcw,
  TriangleAlert,
  PlugZap,
} from "lucide-react";

import AppShell from "@/components/AppShell";
import { fetchJson } from "@/lib/api";
import { getStoredSession } from "@/lib/auth";

type IntegrationStatus = {
  platform: string;
  label: string;
  connected: boolean;
  ready: boolean;
  webhookVerified: boolean;
  lastWebhookAt: string | null;
  lastSuccessfulSyncAt: string | null;
};

type StatusPayload = {
  integrations: IntegrationStatus[];
};

type TestResult = {
  ok?: boolean;
  message?: string;
};

function formatDate(value: string | null) {
  if (!value) return "No activity yet";
  return new Date(value).toLocaleString();
}

function resolveState(integration: IntegrationStatus) {
  if (integration.connected && integration.webhookVerified)
    return {
      label: "Connected",
      tone: "success",
      description: "Live connection verified and receiving events.",
    };

  if (integration.connected)
    return {
      label: "Connected (pending verification)",
      tone: "warning",
      description:
        "Connection established. Waiting for webhook confirmation.",
    };

  if (integration.ready)
    return {
      label: "Ready to connect",
      tone: "muted",
      description:
        "Provider available. Connect this workspace to activate.",
    };

  return {
    label: "Setup required",
    tone: "muted",
    description:
      "Provider configuration must be completed before connecting.",
  };
}

export default function IntegrationsPage() {
  const session = getStoredSession();
  const isPlatformAdmin = session?.user?.role === "platform_admin";

  const [status, setStatus] =
    useState<StatusPayload | null>(null);

  const [testing, setTesting] =
    useState<string | null>(null);

  const [results, setResults] =
    useState<Record<string, TestResult>>({});

  const [error, setError] =
    useState<string | null>(null);

  async function loadStatus() {
    const payload =
      await fetchJson<StatusPayload>(
        "/integrations/meta/status"
      );

    const sorted = payload.integrations.sort(
      (a, b) =>
        Number(b.connected) - Number(a.connected)
    );

    setStatus({ integrations: sorted });
  }

  useEffect(() => {
    loadStatus().catch((e) =>
      setError(e.message)
    );
  }, []);

  async function testConnection(platform: string) {
    if (!isPlatformAdmin) return;

    setTesting(platform);

    try {
      const payload =
        await fetchJson<TestResult>(
          `/integrations/${platform}/test`,
          { method: "POST" }
        );

      setResults((prev) => ({
        ...prev,
        [platform]: payload,
      }));

      await loadStatus();
    } catch (e) {
      setResults((prev) => ({
        ...prev,
        [platform]: {
          ok: false,
          message:
            e instanceof Error
              ? e.message
              : "Test failed",
        },
      }));
    } finally {
      setTesting(null);
    }
  }

  const subtitle = useMemo(
    () =>
      "Connect communication channels and providers to activate campaign delivery, automation triggers, and sync telemetry.",
    []
  );

  const connectedCount =
    status?.integrations.filter(
      (i) => i.connected
    ).length ?? 0;

  return (
    <AppShell
      title="Integrations"
      subtitle={subtitle}
      actions={
        <button
          onClick={() =>
            loadStatus().catch((e) =>
              setError(e.message)
            )
          }
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white"
        >
          <RefreshCcw size={16} />
          Refresh status
        </button>
      }
    >
      {/* GLOBAL STATUS HEADER */}

      <div className="mb-6 flex items-center gap-3 rounded-2xl border bg-white px-5 py-4 shadow-sm">
        <PlugZap className="h-5 w-5 text-slate-700" />

        <div>
          <div className="text-sm font-semibold">
            {connectedCount} active connection
            {connectedCount !== 1 && "s"}
          </div>

          <div className="text-xs text-slate-500">
            Integrations enable campaign delivery
            and automation triggers.
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-600">
          {error}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        {status?.integrations.map((integration) => {
          const state = resolveState(integration);

          return (
            <section
              key={integration.platform}
              className="rounded-2xl border bg-white p-6 shadow-sm"
            >
              {/* HEADER */}

              <div className="flex items-start justify-between">
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-400">
                    {integration.label}
                  </div>

                  <div className="mt-1 text-xl font-semibold">
                    {state.label}
                  </div>

                  <div className="mt-2 text-sm text-slate-600">
                    {state.description}
                  </div>
                </div>

                <div>
                  {state.tone === "success" ? (
                    <CheckCircle2 className="text-emerald-600" />
                  ) : state.tone === "warning" ? (
                    <TriangleAlert className="text-amber-500" />
                  ) : (
                    <CircleOff className="text-slate-400" />
                  )}
                </div>
              </div>

              {/* TELEMETRY */}

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-4">
                  <div className="text-xs uppercase text-slate-400">
                    Last sync
                  </div>

                  <div className="mt-1 font-medium">
                    {formatDate(
                      integration.lastSuccessfulSyncAt
                    )}
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <div className="text-xs uppercase text-slate-400">
                    Webhook activity
                  </div>

                  <div className="mt-1 font-medium">
                    {formatDate(
                      integration.lastWebhookAt
                    )}
                  </div>
                </div>
              </div>

              {/* ACTIONS */}

              <div className="mt-5 flex items-center gap-3">
                {!integration.connected &&
                  integration.ready && (
                    <Link
                      href="/settings"
                      className="rounded-xl border px-4 py-2 text-sm font-semibold"
                    >
                      Connect
                    </Link>
                  )}

                {isPlatformAdmin ? (
                  <button
                    onClick={() =>
                      testConnection(
                        integration.platform
                      )
                    }
                    disabled={
                      testing ===
                      integration.platform
                    }
                    className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
                  >
                    {testing ===
                    integration.platform
                      ? "Testing…"
                      : "Test connection"}
                  </button>
                ) : (
                  <span className="text-xs text-slate-400">
                    Admin access required
                  </span>
                )}
              </div>

              {/* TEST RESULT */}

              {results[integration.platform]
                ?.message && (
                <div
                  className={`mt-4 text-sm ${
                    results[integration.platform]
                      ?.ok === false
                      ? "text-rose-600"
                      : "text-emerald-600"
                  }`}
                >
                  {
                    results[integration.platform]
                      ?.message
                  }
                </div>
              )}
            </section>
          );
        })}
      </div>
    </AppShell>
  );
}