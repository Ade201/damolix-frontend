"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, CircleOff, RefreshCcw, ShieldCheck, TriangleAlert, Wifi } from "lucide-react";
import AppShell from "@/components/AppShell";
import { fetchJson } from "@/lib/api";

type IntegrationStatus = {
  platform: string;
  label: string;
  connected: boolean;
  ready: boolean;
  status: string;
  accountId: string | null;
  businessId: string | null;
  webhookVerified: boolean;
  lastWebhookAt: string | null;
  lastSuccessfulSyncAt: string | null;
  troubleshooting: string[];
};

type StatusPayload = {
  brand: string;
  integrations: IntegrationStatus[];
};

type TestResult = {
  ok?: boolean;
  platform?: string;
  message?: string;
  details?: unknown;
};

function formatDate(value: string | null) {
  if (!value) return "No successful sync yet";
  return new Date(value).toLocaleString();
}

function getStateModel(integration: IntegrationStatus) {
  if (integration.connected) {
    return {
      label: "Connected",
      note: integration.webhookVerified
        ? "Damolix has a confirmed live connection for this integration."
        : "The integration is connected, but Damolix is still waiting on webhook confirmation.",
      badge: integration.webhookVerified ? "Webhook active" : "Webhook not configured",
      badgeTone: integration.webhookVerified ? "success" : "warning",
    };
  }

  if (!integration.ready) {
    return {
      label: "Requires setup",
      note: "Provider credentials or app configuration are missing, so Damolix cannot connect yet.",
      badge: "Requires setup",
      badgeTone: "muted",
    };
  }

  return {
    label: "Not connected",
    note: "Damolix can connect to this provider, but no live account has been linked for this workspace yet.",
    badge: "Not connected",
    badgeTone: "muted",
  };
}

export default function IntegrationsPage() {
  const [status, setStatus] = useState<StatusPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [testing, setTesting] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, TestResult>>({});
  const [whatsAppForm, setWhatsAppForm] = useState({ to: "", message: "Damolix test message" });

  async function loadStatus() {
    const payload = await fetchJson<StatusPayload>("/integrations/meta/status");
    setStatus(payload);
  }

  useEffect(() => {
    loadStatus().catch((loadError) => setError(loadError.message));
  }, []);

  async function testPlatform(platform: string) {
    setTesting(platform);
    setError(null);
    try {
      const path =
        platform === "whatsapp"
          ? "/integrations/meta/test"
          : `/integrations/${platform}/test`;
      const payload = await fetchJson<{ results?: TestResult[] } & TestResult>(path, { method: "POST" });
      if (platform === "whatsapp" && payload.results) {
        const item = payload.results.find((result) => result.platform === "whatsapp");
        if (item) setResults((current) => ({ ...current, whatsapp: item }));
      } else {
        setResults((current) => ({ ...current, [platform]: payload }));
      }
      await loadStatus();
    } catch (testError) {
      setResults((current) => ({
        ...current,
        [platform]: { ok: false, platform, message: testError instanceof Error ? testError.message : "Connection test failed." },
      }));
    } finally {
      setTesting(null);
    }
  }

  async function sendWhatsAppTest(event: FormEvent) {
    event.preventDefault();
    setTesting("whatsapp-message");
    try {
      const payload = await fetchJson<TestResult>("/integrations/whatsapp/test-message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(whatsAppForm),
      });
      setResults((current) => ({ ...current, "whatsapp-message": payload }));
      await loadStatus();
    } catch (sendError) {
      setResults((current) => ({
        ...current,
        "whatsapp-message": {
          ok: false,
          platform: "whatsapp",
          message: sendError instanceof Error ? sendError.message : "Test message failed.",
        },
      }));
    } finally {
      setTesting(null);
    }
  }

  const subtitle = useMemo(
    () => "Live Meta connection status, webhook verification, and platform sanity checks without exposing callback secrets or token previews.",
    [],
  );

  function resolveActionState(integration: IntegrationStatus) {
    if (integration.connected) {
      return { label: "Disconnect", kind: "disconnect" as const, disabled: false };
    }
    if (!integration.ready) {
      return { label: "Requires provider setup", kind: "unavailable" as const, disabled: true };
    }
    return { label: "Connect in settings", kind: "connect" as const, disabled: false };
  }

  async function disconnectPlatform(platform: string) {
    setTesting(`disconnect-${platform}`);
    setError(null);
    try {
      await fetchJson(`/integrations/meta/${platform}/disconnect`, { method: "POST" });
      await loadStatus();
    } catch (disconnectError) {
      setError(disconnectError instanceof Error ? disconnectError.message : "Disconnect failed.");
    } finally {
      setTesting(null);
    }
  }

  return (
    <AppShell
      title="Meta Integrations"
      subtitle={subtitle}
      actions={(
        <button
          type="button"
          onClick={() => loadStatus().catch((loadError) => setError(loadError.message))}
          className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white"
        >
          <RefreshCcw className="h-4 w-4" />
          Refresh
        </button>
      )}
    >
      {error ? <div className="mb-6 rounded-3xl border border-rose-200 bg-rose-50 p-4 text-rose-700">{error}</div> : null}

      <div className="grid gap-6 xl:grid-cols-2">
        {status?.integrations.map((integration) => {
          const actionState = resolveActionState(integration);
          const stateModel = getStateModel(integration);
          return (
          <section key={integration.platform} className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-500">{integration.label}</p>
                <h2 className="mt-2 text-2xl font-black text-slate-950">{stateModel.label}</h2>
                <p className="mt-2 max-w-xl text-sm leading-7 text-slate-700">{stateModel.note}</p>
              </div>
              <div className="flex flex-col items-end gap-3">
                <div className={`inline-flex items-center gap-2 rounded-2xl px-3 py-2 text-xs font-semibold ${
                  stateModel.badgeTone === "success"
                    ? "bg-emerald-100 text-emerald-700"
                    : stateModel.badgeTone === "warning"
                      ? "bg-amber-100 text-amber-700"
                      : "bg-slate-100 text-slate-700"
                }`}>
                  {stateModel.badgeTone === "success" ? <CheckCircle2 className="h-4 w-4" /> : stateModel.badgeTone === "warning" ? <TriangleAlert className="h-4 w-4" /> : <CircleOff className="h-4 w-4" />}
                  {stateModel.badge}
                </div>
                {actionState.kind === "disconnect" ? (
                  <button
                    type="button"
                    onClick={() => disconnectPlatform(integration.platform)}
                    disabled={testing === `disconnect-${integration.platform}`}
                    className="rounded-2xl border border-rose-300 bg-white px-4 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-60"
                  >
                    {testing === `disconnect-${integration.platform}` ? "Disconnecting…" : actionState.label}
                  </button>
                ) : actionState.kind === "connect" ? (
                  <Link href="/settings" className="rounded-2xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition hover:border-slate-400">
                    {actionState.label}
                  </Link>
                ) : (
                  <button type="button" disabled className="rounded-2xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-500">
                    {actionState.label}
                  </button>
                )}
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Connection health</p>
                <p className="mt-2 font-semibold text-slate-950">{integration.connected ? "Live workspace connection" : integration.ready ? "Ready to connect" : "Setup incomplete"}</p>
                <p className="mt-2 text-sm text-slate-700">{integration.connected ? "Damolix has received enough backend evidence to treat this integration as connected." : integration.ready ? "The provider is available, but this workspace has not linked it yet." : "Provider setup must be completed before users can connect it."}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Last Sync</p>
                <p className="mt-2 font-semibold text-slate-950">{formatDate(integration.lastSuccessfulSyncAt)}</p>
                <p className="mt-2 text-sm text-slate-700">{integration.lastWebhookAt ? `Most recent webhook: ${formatDate(integration.lastWebhookAt)}` : "No webhook activity has been confirmed for this workspace yet."}</p>
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Wifi className="h-4 w-4" />
                Live connection check
              </div>
              <p className="mt-2 text-sm text-slate-700">
                Damolix only surfaces backend-confirmed state here. Secrets and provider tokens stay server-side.
              </p>
              <button
                type="button"
                onClick={() => testPlatform(integration.platform)}
                disabled={testing === integration.platform}
                className="mt-4 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
              >
                {testing === integration.platform ? "Testing…" : "Test connection"}
              </button>
              {results[integration.platform]?.message ? (
                <p className={`mt-3 text-sm ${results[integration.platform]?.ok === false ? "text-rose-600" : "text-emerald-700"}`}>
                  {results[integration.platform]?.message}
                </p>
              ) : null}
            </div>

            {integration.platform === "whatsapp" ? (
              <form className="mt-5 rounded-2xl border border-slate-200 p-4" onSubmit={sendWhatsAppTest}>
                <p className="text-sm font-semibold text-slate-900">Send a live WhatsApp test message</p>
                <div className="mt-3 grid gap-3">
                  <input
                    className="rounded-2xl border border-slate-200 px-4 py-3"
                    placeholder="Recipient phone number"
                    value={whatsAppForm.to}
                    onChange={(event) => setWhatsAppForm((current) => ({ ...current, to: event.target.value }))}
                  />
                  <textarea
                    className="min-h-24 rounded-2xl border border-slate-200 px-4 py-3"
                    value={whatsAppForm.message}
                    onChange={(event) => setWhatsAppForm((current) => ({ ...current, message: event.target.value }))}
                  />
                  <button
                    type="submit"
                    disabled={testing === "whatsapp-message"}
                    className="rounded-2xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 disabled:opacity-60"
                  >
                    {testing === "whatsapp-message" ? "Sending…" : "Send test message"}
                  </button>
                  {results["whatsapp-message"]?.message ? (
                    <p className={`text-sm ${results["whatsapp-message"]?.ok === false ? "text-rose-600" : "text-emerald-700"}`}>
                      {results["whatsapp-message"]?.message}
                    </p>
                  ) : null}
                </div>
              </form>
            ) : null}

            {!integration.connected && integration.ready ? (
              <div className="mt-5 rounded-2xl bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-950">Next step</p>
                <p className="mt-2 text-sm leading-7 text-slate-700">Open Settings to finish the provider connection for this workspace. Damolix will keep this state as not connected until the backend confirms a real link.</p>
              </div>
            ) : null}
          </section>
          );
        })}
      </div>
    </AppShell>
  );
}
