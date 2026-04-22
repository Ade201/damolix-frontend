"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { CheckCircle2, Copy, RefreshCcw, TriangleAlert, Wifi } from "lucide-react";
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
  tokenPreview: string | null;
  webhookVerified: boolean;
  lastWebhookAt: string | null;
  lastSuccessfulSyncAt: string | null;
  callbackUrl: string | null;
  verifyTokenPreview: string | null;
  troubleshooting: string[];
};

type StatusPayload = {
  brand: string;
  callbackUrl: string | null;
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

  const subtitle = useMemo(() => {
    if (!status?.callbackUrl) {
      return "Live Meta connection status, webhook verification, and platform sanity checks.";
    }
    return `Live Meta connection status, webhook verification, and platform sanity checks. Callback URL: ${status.callbackUrl}`;
  }, [status?.callbackUrl]);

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
        {status?.integrations.map((integration) => (
          <section key={integration.platform} className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-500">{integration.label}</p>
                <h2 className="mt-2 text-2xl font-black text-slate-950">{integration.connected ? "Connected" : "Configuration needed"}</h2>
              </div>
              <div className={`inline-flex items-center gap-2 rounded-2xl px-3 py-2 text-xs font-semibold ${integration.webhookVerified ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                {integration.webhookVerified ? <CheckCircle2 className="h-4 w-4" /> : <TriangleAlert className="h-4 w-4" />}
                {integration.webhookVerified ? "Webhook verified" : "Webhook pending"}
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Account ID</p>
                <p className="mt-2 font-semibold text-slate-900">{integration.accountId || "Missing"}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Business ID</p>
                <p className="mt-2 font-semibold text-slate-900">{integration.businessId || "Missing"}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Token Preview</p>
                <div className="mt-2 flex items-center gap-2 font-semibold text-slate-900">
                  <span>{integration.tokenPreview || "Missing"}</span>
                  {integration.tokenPreview ? (
                    <button
                      type="button"
                      onClick={() => navigator.clipboard.writeText(integration.tokenPreview || "")}
                      className="rounded-xl border border-slate-200 p-2 text-slate-500"
                      title="Copy masked token preview"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Last Sync</p>
                <p className="mt-2 font-semibold text-slate-900">{formatDate(integration.lastSuccessfulSyncAt)}</p>
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Wifi className="h-4 w-4" />
                Live connection check
              </div>
              <p className="mt-2 text-sm text-slate-600">
                Callback URL: {integration.callbackUrl || "Missing"}
                <br />
                Verify token preview: {integration.verifyTokenPreview || "Missing"}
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

            <div className="mt-5 rounded-2xl bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-900">Troubleshooting notes</p>
              <div className="mt-3 space-y-2 text-sm text-slate-600">
                {integration.troubleshooting.map((item) => (
                  <p key={item}>{item}</p>
                ))}
              </div>
            </div>
          </section>
        ))}
      </div>
    </AppShell>
  );
}
