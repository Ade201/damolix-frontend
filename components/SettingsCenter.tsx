"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { Copy, Download, ExternalLink, KeyRound, RefreshCcw, ShieldCheck } from "lucide-react";
import AppShell from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import ConfirmationModal from "@/components/ui/ConfirmationModal";
import { EmptyState, InlineLoading, PageSkeleton } from "@/components/ui/Feedback";
import { fetchJson } from "@/lib/api";
import {
  getStoredSession,
  persistSession,
  type AuthSession,
  type WorkspaceContext,
  type WorkspaceSummary,
} from "@/lib/auth";
import { listPlatforms } from "@/lib/platforms";

type Account = { platform: string; label: string; connected: boolean; status: string; actionUrl: string | null };
type WorkspacePayload = {
  workspaces: WorkspaceSummary[];
  currentWorkspace: WorkspaceContext | null;
  user?: AuthSession["user"];
  dashboardPath?: string;
};
type AiOverview = {
  settings: {
    enabled: boolean;
    require_human_approval: boolean;
    fallback_mode: string;
    auto_send_enabled: boolean;
    max_requests_per_hour: number;
  };
  usage: { limit: number; used: number; remaining: number } | null;
};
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
type ApiKeyRecord = {
  id: number | string;
  label: string;
  key_preview: string;
  status: string;
  last_used_at: string | null;
  created_at: string;
  updated_at: string;
};
type AuditLogRecord = {
  id: string;
  scope: string;
  action_type: string;
  note: string | null;
  created_at: string;
};
type SettingsOverview = {
  user: AuthSession["user"];
  workspace: WorkspaceContext | null;
  connectedAccounts: Account[];
  ai: AiOverview;
  apiKeys: ApiKeyRecord[];
  auditLogs: AuditLogRecord[];
  integrations: IntegrationStatus[];
  legalLinks: {
    privacy: string;
    terms: string;
  };
};
type AuthPayload = AuthSession & {
  message?: string;
};
type ConfirmationState = {
  title: string;
  description: string;
  actionLabel: string;
  tone?: "danger" | "default";
  onConfirm: () => Promise<void>;
} | null;

const PLAN_OPTIONS = [
  { value: "free_basic", label: "Free / Basic" },
  { value: "standard", label: "Standard" },
  { value: "premium", label: "Premium" },
  { value: "pro", label: "Pro" },
  { value: "team_agency", label: "Team / Agency" },
];

const CURRENCY_OPTIONS = ["USD", "EUR", "GBP", "CAD", "AUD", "INR"];
const LANGUAGE_OPTIONS = [
  { value: "en", label: "English" },
  { value: "es", label: "Spanish" },
  { value: "fr", label: "French" },
  { value: "de", label: "German" },
  { value: "pt", label: "Portuguese" },
];
const TIMEZONE_OPTIONS = [
  "America/Chicago",
  "America/New_York",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Dubai",
  "Asia/Singapore",
];

function formatMoney(amountMinor: number, currency: string) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format((amountMinor || 0) / 100);
}

function formatDate(value: string | null | undefined, empty = "Not available") {
  if (!value) return empty;
  return new Date(value).toLocaleString();
}

function copyText(value: string) {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(value).catch(() => {});
  }
}

export default function SettingsCenter() {
  const platforms = useMemo(() => listPlatforms(), []);
  const { showToast } = useToast();
  const [message, setMessage] = useState<string | null>(null);
  const [workspaceState, setWorkspaceState] = useState<WorkspacePayload | null>(null);
  const [settingsOverview, setSettingsOverview] = useState<SettingsOverview | null>(null);
  const [createForm, setCreateForm] = useState({ name: "", account_type: "agency", currency_preference: "USD" });
  const [inviteForm, setInviteForm] = useState({ email: "", role: "member" });
  const [clientForm, setClientForm] = useState({ name: "", primary_contact_email: "" });
  const [currencyForm, setCurrencyForm] = useState("USD");
  const [planForm, setPlanForm] = useState({ plan_code: "pro", billing_cycle: "monthly" });
  const [aiSettings, setAiSettings] = useState<AiOverview | null>(null);
  const [profileForm, setProfileForm] = useState({
    name: "",
    phone: "",
    avatar_url: "",
    language: "en",
    timezone: "America/Chicago",
  });
  const [securityForm, setSecurityForm] = useState({
    current_password: "",
    new_password: "",
    session_timeout_minutes: 480,
    login_alerts: true,
  });
  const [notificationForm, setNotificationForm] = useState({
    email: true,
    product: true,
    security: true,
    billing: true,
    digest: "daily",
  });
  const [preferenceForm, setPreferenceForm] = useState({
    preferred_channels: ["linkedin"],
    language: "en",
    timezone: "America/Chicago",
    appearance: {
      theme: "light",
      density: "comfortable",
      accent: "cyan",
    },
    platform_preferences: {
      default_platform: "linkedin",
      auto_expand_details: true,
    },
  });
  const [apiKeyLabel, setApiKeyLabel] = useState("Production API key");
  const [latestRawKey, setLatestRawKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<ConfirmationState>(null);

  function notify(messageText: string, tone: "success" | "error" = "success") {
    setMessage(messageText);
    showToast({
      tone,
      title: tone === "error" ? "Settings action failed" : "Settings updated",
      description: messageText,
    });
  }

  function handleError(error: unknown, fallback: string) {
    const messageText = error instanceof Error ? error.message : fallback;
    notify(messageText, "error");
  }

  async function refreshWorkspaceState() {
    const payload = await fetchJson<WorkspacePayload>("/workspaces");
    setWorkspaceState(payload);
    const stored = getStoredSession();
    if (stored) {
      persistSession({
        ...stored,
        user: payload.user || stored.user,
        workspaces: payload.workspaces,
        currentWorkspace: payload.currentWorkspace || stored.currentWorkspace || null,
        dashboardPath: payload.dashboardPath || stored.dashboardPath,
      });
    }
    return payload;
  }

  async function loadSettings() {
    const payload = await fetchJson<SettingsOverview>("/settings/overview");
    setSettingsOverview(payload);
    setAiSettings(payload.ai);
    setProfileForm({
      name: payload.user.name || "",
      phone: payload.user.phone || "",
      avatar_url: payload.user.avatar_url || "",
      language: payload.user.language || "en",
      timezone: payload.user.timezone || "America/Chicago",
    });
    setSecurityForm({
      current_password: "",
      new_password: "",
      session_timeout_minutes: payload.user.security_preferences?.session_timeout_minutes || 480,
      login_alerts: payload.user.security_preferences?.login_alerts ?? true,
    });
    setNotificationForm({
      email: payload.user.notification_preferences?.email ?? true,
      product: payload.user.notification_preferences?.product ?? true,
      security: payload.user.notification_preferences?.security ?? true,
      billing: payload.user.notification_preferences?.billing ?? true,
      digest: payload.user.notification_preferences?.digest || "daily",
    });
    setPreferenceForm({
      preferred_channels: payload.user.preferred_channels?.length
        ? payload.user.preferred_channels
        : [payload.user.platform_preferences?.default_platform || "linkedin"],
      language: payload.user.language || "en",
      timezone: payload.user.timezone || "America/Chicago",
      appearance: {
        theme: payload.user.appearance_preferences?.theme || "light",
        density: payload.user.appearance_preferences?.density || "comfortable",
        accent: payload.user.appearance_preferences?.accent || "cyan",
      },
      platform_preferences: {
        default_platform: payload.user.platform_preferences?.default_platform || "linkedin",
        auto_expand_details: payload.user.platform_preferences?.auto_expand_details ?? true,
      },
    });
    return payload;
  }

  async function loadPage() {
    if (!settingsOverview) setLoading(true);
    else setRefreshing(true);
    try {
      const [workspacePayload, overview] = await Promise.all([refreshWorkspaceState(), loadSettings()]);
      const billing = workspacePayload.currentWorkspace?.billing;
      setCurrencyForm(billing?.currency || workspacePayload.currentWorkspace?.workspace?.currency_preference || "USD");
      setPlanForm((current) => ({
        ...current,
        plan_code: billing?.plan_code || current.plan_code,
        billing_cycle: billing?.billing_cycle || current.billing_cycle,
      }));
      if (!message && !overview.workspace && !workspacePayload.currentWorkspace) {
        setMessage("No active workspace yet. Create one below to unlock full settings.");
      }
    } catch (error) {
      handleError(error, "Failed to load settings.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadPage().catch((error) => handleError(error, "Failed to load settings."));
  }, []);

  function syncAuthPayload(payload: AuthPayload, successMessage: string) {
    persistSession(payload);
    setWorkspaceState((current) => ({
      workspaces: payload.workspaces || current?.workspaces || [],
      currentWorkspace: payload.currentWorkspace || current?.currentWorkspace || null,
      user: payload.user,
      dashboardPath: payload.dashboardPath,
    }));
    notify(payload.message || successMessage);
  }

  async function createWorkspace(event: FormEvent) {
    event.preventDefault();
    const payload = await fetchJson<WorkspacePayload>("/workspaces", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(createForm),
    });
    notify("Workspace created.");
    setCreateForm({ name: "", account_type: "agency", currency_preference: "USD" });
    await Promise.all([refreshWorkspaceState(), loadSettings()]);
    setCurrencyForm(payload.currentWorkspace?.billing?.currency || createForm.currency_preference);
  }

  async function sendInvite(event: FormEvent) {
    event.preventDefault();
    const workspaceId = workspaceState?.currentWorkspace?.workspace?.id;
    if (!workspaceId) return;
    const payload = await fetchJson<{ invitation: { invite_link?: string | null } }>(
      `/workspaces/${workspaceId}/invitations`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(inviteForm),
      },
    );
    notify(`Invitation created.${payload.invitation.invite_link ? ` Link: ${payload.invitation.invite_link}` : ""}`);
    setInviteForm({ email: "", role: "member" });
    await Promise.all([refreshWorkspaceState(), loadSettings()]);
  }

  async function createClient(event: FormEvent) {
    event.preventDefault();
    const workspaceId = workspaceState?.currentWorkspace?.workspace?.id;
    if (!workspaceId) return;
    await fetchJson(`/workspaces/${workspaceId}/clients`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(clientForm),
    });
    notify("Client added.");
    setClientForm({ name: "", primary_contact_email: "" });
    await Promise.all([refreshWorkspaceState(), loadSettings()]);
  }

  async function removeMember(memberUserId: number) {
    const workspaceId = workspaceState?.currentWorkspace?.workspace?.id;
    if (!workspaceId) return;
    await fetchJson(`/workspaces/${workspaceId}/members/${memberUserId}`, { method: "DELETE" });
    notify("Member removed.");
    await Promise.all([refreshWorkspaceState(), loadSettings()]);
  }

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    const payload = await fetchJson<AuthPayload>("/settings/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profileForm),
    });
    syncAuthPayload(payload, "Profile updated.");
    await loadSettings();
  }

  async function saveSecurity(event: FormEvent) {
    event.preventDefault();
    const payload = await fetchJson<AuthPayload>("/settings/security", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(securityForm),
    });
    syncAuthPayload(payload, "Security settings updated.");
    setSecurityForm((current) => ({ ...current, current_password: "", new_password: "" }));
    await loadSettings();
  }

  async function saveNotifications(event: FormEvent) {
    event.preventDefault();
    const payload = await fetchJson<AuthPayload>("/settings/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(notificationForm),
    });
    syncAuthPayload(payload, "Notifications updated.");
    await loadSettings();
  }

  async function savePreferences(event: FormEvent) {
    event.preventDefault();
    const payload = await fetchJson<AuthPayload>("/settings/preferences", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(preferenceForm),
    });
    syncAuthPayload(payload, "Preferences updated.");
    await loadSettings();
  }

  async function saveCurrency(event: FormEvent) {
    event.preventDefault();
    await fetchJson("/billing/currency", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currency: currencyForm }),
    });
    notify("Billing currency updated.");
    await Promise.all([refreshWorkspaceState(), loadSettings()]);
  }

  async function updatePlan(event: FormEvent) {
    event.preventDefault();
    const payload = await fetchJson<{ checkoutUrl?: string }>("/billing/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...planForm,
        currency: currencyForm,
      }),
    });
    if (payload.checkoutUrl) {
      window.location.href = payload.checkoutUrl;
      return;
    }
    notify("Plan updated.");
    await Promise.all([refreshWorkspaceState(), loadSettings()]);
  }

  async function openBillingPortal() {
    const payload = await fetchJson<{ url: string }>("/billing/portal", { method: "POST" });
    window.location.href = payload.url;
  }

  async function cancelPlan(immediate = false) {
    await fetchJson("/billing/cancel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ immediate }),
    });
    notify(immediate ? "Subscription canceled immediately." : "Subscription will end at the current billing period.");
    await Promise.all([refreshWorkspaceState(), loadSettings()]);
  }

  async function resumePlan() {
    await fetchJson("/billing/resume", { method: "POST" });
    notify("Subscription resumed.");
    await Promise.all([refreshWorkspaceState(), loadSettings()]);
  }

  async function saveAiSettings(event: FormEvent) {
    event.preventDefault();
    if (!aiSettings) return;
    const payload = await fetchJson<AiOverview>("/ai/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(aiSettings.settings),
    });
    setAiSettings(payload);
    notify("AI settings updated.");
    await loadSettings();
  }

  async function createApiKey(event: FormEvent) {
    event.preventDefault();
    const payload = await fetchJson<{ apiKey: ApiKeyRecord; rawKey: string; message?: string }>("/settings/api-keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label: apiKeyLabel }),
    });
    setLatestRawKey(payload.rawKey);
    setApiKeyLabel("Production API key");
    notify(payload.message || "API key created.");
    await loadSettings();
  }

  async function revokeApiKey(id: number | string) {
    await fetchJson(`/settings/api-keys/${id}`, { method: "DELETE" });
    notify("API key revoked.");
    await loadSettings();
  }

  async function exportWorkspaceData() {
    const payload = await fetchJson<{ export: unknown }>("/settings/export");
    const blob = new Blob([JSON.stringify(payload.export, null, 2)], { type: "application/json" });
    const objectUrl = window.URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = `damolix-export-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    window.URL.revokeObjectURL(objectUrl);
    notify("Workspace export downloaded.");
  }

  const currentRole = workspaceState?.currentWorkspace?.workspace?.role || "viewer";
  const canManageInvites = ["owner", "admin", "manager"].includes(currentRole);
  const canRemoveMembers = ["owner", "admin"].includes(currentRole);
  const canManageBilling = ["owner", "admin"].includes(currentRole);
  const billing = workspaceState?.currentWorkspace?.billing;
  const usage = workspaceState?.currentWorkspace?.usage;

  if (loading && !settingsOverview) {
    return (
      <AppShell title="Damolix Settings" subtitle="Production workspace settings and controls.">
        <PageSkeleton cards={4} />
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Damolix Settings"
      subtitle="Profile, security, billing, integrations, AI controls, audit logs, and workspace operations."
      actions={
        <button
          type="button"
          onClick={() => loadPage().catch((error) => handleError(error, "Refresh failed."))}
          className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white"
        >
          <RefreshCcw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          {refreshing ? "Refreshing…" : "Refresh settings"}
        </button>
      }
    >
      {message ? <div className="mb-4 rounded-3xl border border-sky-200 bg-sky-50 p-4 text-sky-700">{message}</div> : null}

      {latestRawKey ? (
        <div className="mb-6 rounded-[1.75rem] border border-emerald-200 bg-emerald-50 p-5 text-emerald-800">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em]">API key created</p>
              <p className="mt-2 font-mono text-sm">{latestRawKey}</p>
              <p className="mt-2 text-sm">This raw key is only shown once. Copy it before leaving this page.</p>
            </div>
            <button
              type="button"
              onClick={() => copyText(latestRawKey)}
              className="inline-flex items-center gap-2 rounded-2xl border border-emerald-300 px-4 py-3 text-sm font-semibold text-emerald-700"
            >
              <Copy className="h-4 w-4" />
              Copy key
            </button>
          </div>
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[1.08fr_0.92fr]">
        <section className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {settingsOverview?.connectedAccounts.map((account) => (
              <div key={account.platform} className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">{account.label}</p>
                <p className={`mt-3 text-2xl font-black ${account.connected ? "text-emerald-600" : "text-slate-900"}`}>{account.status}</p>
                <p className="mt-2 text-sm text-slate-500">{account.connected ? "Live account connected" : "Connection required"}</p>
              </div>
            ))}
          </div>

          <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-black text-slate-900">Profile</h2>
                <p className="mt-2 text-sm text-slate-600">Update your Damolix identity, language, and regional defaults.</p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                Active workspace: {workspaceState?.currentWorkspace?.workspace?.name || "None"}
              </div>
            </div>
            <form className="mt-6 grid gap-4 md:grid-cols-2" onSubmit={(event) => saveProfile(event).catch((error) => setMessage(error.message))}>
              <input className="rounded-2xl border border-slate-200 px-4 py-3" placeholder="Full name" value={profileForm.name} onChange={(event) => setProfileForm({ ...profileForm, name: event.target.value })} />
              <input className="rounded-2xl border border-slate-200 px-4 py-3" placeholder="Phone" value={profileForm.phone} onChange={(event) => setProfileForm({ ...profileForm, phone: event.target.value })} />
              <input className="rounded-2xl border border-slate-200 px-4 py-3 md:col-span-2" placeholder="Avatar URL" value={profileForm.avatar_url} onChange={(event) => setProfileForm({ ...profileForm, avatar_url: event.target.value })} />
              <select className="rounded-2xl border border-slate-200 px-4 py-3" value={profileForm.language} onChange={(event) => setProfileForm({ ...profileForm, language: event.target.value })}>
                {LANGUAGE_OPTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
              <select className="rounded-2xl border border-slate-200 px-4 py-3" value={profileForm.timezone} onChange={(event) => setProfileForm({ ...profileForm, timezone: event.target.value })}>
                {TIMEZONE_OPTIONS.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
              <button className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white md:col-span-2">Save profile</button>
            </form>
          </div>

          <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black text-slate-900">Security</h2>
            <p className="mt-2 text-sm text-slate-600">Password controls, session behavior, and login alerts.</p>
            <form className="mt-6 grid gap-4 md:grid-cols-2" onSubmit={(event) => saveSecurity(event).catch((error) => setMessage(error.message))}>
              <input type="password" className="rounded-2xl border border-slate-200 px-4 py-3" placeholder="Current password" value={securityForm.current_password} onChange={(event) => setSecurityForm({ ...securityForm, current_password: event.target.value })} />
              <input type="password" className="rounded-2xl border border-slate-200 px-4 py-3" placeholder="New password" value={securityForm.new_password} onChange={(event) => setSecurityForm({ ...securityForm, new_password: event.target.value })} />
              <input type="number" min={30} className="rounded-2xl border border-slate-200 px-4 py-3" value={securityForm.session_timeout_minutes} onChange={(event) => setSecurityForm({ ...securityForm, session_timeout_minutes: Number(event.target.value) || 30 })} />
              <label className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
                <span>Login alerts</span>
                <input type="checkbox" checked={securityForm.login_alerts} onChange={(event) => setSecurityForm({ ...securityForm, login_alerts: event.target.checked })} />
              </label>
              <button className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white md:col-span-2">Save security settings</button>
            </form>
          </div>

          <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black text-slate-900">Notifications</h2>
            <p className="mt-2 text-sm text-slate-600">Control operational notices, billing updates, and digest frequency.</p>
            <form className="mt-6 grid gap-3 md:grid-cols-2" onSubmit={(event) => saveNotifications(event).catch((error) => setMessage(error.message))}>
              {[
                { key: "email", label: "Email notifications" },
                { key: "product", label: "Product updates" },
                { key: "security", label: "Security alerts" },
                { key: "billing", label: "Billing notices" },
              ].map((item) => (
                <label key={item.key} className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
                  <span>{item.label}</span>
                  <input
                    type="checkbox"
                    checked={notificationForm[item.key as keyof typeof notificationForm] as boolean}
                    onChange={(event) => setNotificationForm({ ...notificationForm, [item.key]: event.target.checked })}
                  />
                </label>
              ))}
              <select className="rounded-2xl border border-slate-200 px-4 py-3 md:col-span-2" value={notificationForm.digest} onChange={(event) => setNotificationForm({ ...notificationForm, digest: event.target.value })}>
                <option value="realtime">Realtime digest</option>
                <option value="daily">Daily digest</option>
                <option value="weekly">Weekly digest</option>
              </select>
              <button className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white md:col-span-2">Save notifications</button>
            </form>
          </div>

          <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black text-slate-900">AI Preferences</h2>
            <p className="mt-2 text-sm text-slate-600">Suggestion-only AI with explicit fallback and usage ceilings.</p>
            {aiSettings ? (
              <form className="mt-5 grid gap-3" onSubmit={(event) => saveAiSettings(event).catch((error) => setMessage(error.message))}>
                <label className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
                  <span>Enable AI suggestions</span>
                  <input type="checkbox" checked={aiSettings.settings.enabled} onChange={(event) => setAiSettings({ ...aiSettings, settings: { ...aiSettings.settings, enabled: event.target.checked } })} />
                </label>
                <label className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
                  <span>Require human approval</span>
                  <input type="checkbox" checked={aiSettings.settings.require_human_approval} onChange={(event) => setAiSettings({ ...aiSettings, settings: { ...aiSettings.settings, require_human_approval: event.target.checked } })} />
                </label>
                <input className="rounded-2xl border border-slate-200 px-4 py-3" type="number" min={1} value={aiSettings.settings.max_requests_per_hour} onChange={(event) => setAiSettings({ ...aiSettings, settings: { ...aiSettings.settings, max_requests_per_hour: Number(event.target.value) || 1 } })} />
                <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                  {aiSettings.usage
                    ? `Requests this hour: ${aiSettings.usage.used}/${aiSettings.usage.limit}. Remaining ${aiSettings.usage.remaining}.`
                    : "Usage unavailable."}
                </div>
                <button className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white">Save AI settings</button>
              </form>
            ) : (
              <p className="mt-4 text-sm text-slate-500">Loading AI settings…</p>
            )}
          </div>

          <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black text-slate-900">Platform Preferences</h2>
            <p className="mt-2 text-sm text-slate-600">These settings affect product behavior, including campaign defaults and workspace presentation.</p>
            <form className="mt-6 grid gap-4" onSubmit={(event) => savePreferences(event).catch((error) => setMessage(error.message))}>
              <div className="grid gap-4 md:grid-cols-2">
                <select className="rounded-2xl border border-slate-200 px-4 py-3" value={preferenceForm.platform_preferences.default_platform} onChange={(event) => setPreferenceForm({ ...preferenceForm, platform_preferences: { ...preferenceForm.platform_preferences, default_platform: event.target.value } })}>
                  {platforms.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}
                </select>
                <select className="rounded-2xl border border-slate-200 px-4 py-3" value={preferenceForm.appearance.theme} onChange={(event) => setPreferenceForm({ ...preferenceForm, appearance: { ...preferenceForm.appearance, theme: event.target.value } })}>
                  <option value="light">Light</option>
                  <option value="midnight">Midnight</option>
                </select>
                <select className="rounded-2xl border border-slate-200 px-4 py-3" value={preferenceForm.appearance.density} onChange={(event) => setPreferenceForm({ ...preferenceForm, appearance: { ...preferenceForm.appearance, density: event.target.value } })}>
                  <option value="comfortable">Comfortable</option>
                  <option value="compact">Compact</option>
                </select>
                <select className="rounded-2xl border border-slate-200 px-4 py-3" value={preferenceForm.appearance.accent} onChange={(event) => setPreferenceForm({ ...preferenceForm, appearance: { ...preferenceForm.appearance, accent: event.target.value } })}>
                  <option value="cyan">Cyan</option>
                  <option value="emerald">Emerald</option>
                  <option value="amber">Amber</option>
                  <option value="rose">Rose</option>
                </select>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {platforms.map((item) => (
                  <label key={item.key} className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
                    <span>{item.label}</span>
                    <input
                      type="checkbox"
                      checked={preferenceForm.preferred_channels.includes(item.key)}
                      onChange={(event) =>
                        setPreferenceForm((current) => ({
                          ...current,
                          preferred_channels: event.target.checked
                            ? Array.from(new Set([...current.preferred_channels, item.key]))
                            : current.preferred_channels.filter((channel) => channel !== item.key),
                        }))
                      }
                    />
                  </label>
                ))}
              </div>
              <label className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
                <span>Auto-expand details in the workspace</span>
                <input type="checkbox" checked={preferenceForm.platform_preferences.auto_expand_details} onChange={(event) => setPreferenceForm({ ...preferenceForm, platform_preferences: { ...preferenceForm.platform_preferences, auto_expand_details: event.target.checked } })} />
              </label>
              <button className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white">Save platform preferences</button>
            </form>
          </div>

          <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-black text-slate-900">Billing</h2>
                <p className="mt-2 text-sm text-slate-600">
                  {billing ? `${billing.plan_label} • ${billing.status} • ${formatMoney(billing.amount_minor, billing.currency)}` : "Billing is not configured yet."}
                </p>
              </div>
              {usage && billing ? (
                <div className="grid gap-2 text-right text-xs text-slate-500">
                  <p>Campaigns {usage.campaigns}/{billing.limits.campaigns}</p>
                  <p>Leads {usage.leads}/{billing.limits.leads}</p>
                  <p>Members {usage.members}/{billing.limits.members}</p>
                  <p>Clients {usage.clients}/{billing.limits.clients}</p>
                </div>
              ) : null}
            </div>

            {canManageBilling ? (
              <div className="mt-6 grid gap-6 lg:grid-cols-2">
                <form className="grid gap-3" onSubmit={(event) => saveCurrency(event).catch((error) => setMessage(error.message))}>
                  <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Currency</h3>
                  <select className="rounded-2xl border border-slate-200 px-4 py-3" value={currencyForm} onChange={(event) => setCurrencyForm(event.target.value)}>
                    {CURRENCY_OPTIONS.map((currency) => <option key={currency} value={currency}>{currency}</option>)}
                  </select>
                  <button className="rounded-2xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700">Save currency</button>
                </form>

                <form className="grid gap-3" onSubmit={(event) => updatePlan(event).catch((error) => setMessage(error.message))}>
                  <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Plan</h3>
                  <select className="rounded-2xl border border-slate-200 px-4 py-3" value={planForm.plan_code} onChange={(event) => setPlanForm({ ...planForm, plan_code: event.target.value })}>
                    {PLAN_OPTIONS.map((plan) => <option key={plan.value} value={plan.value}>{plan.label}</option>)}
                  </select>
                  <select className="rounded-2xl border border-slate-200 px-4 py-3" value={planForm.billing_cycle} onChange={(event) => setPlanForm({ ...planForm, billing_cycle: event.target.value })}>
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                  <button className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white">Upgrade / change plan</button>
                </form>
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-500">Your role does not allow billing changes.</p>
            )}

            <div className="mt-6 flex flex-wrap gap-3">
              {canManageBilling ? (
                <>
                  {billing?.provider === "stripe" ? (
                    <button type="button" onClick={() => openBillingPortal().catch((error) => handleError(error, "Billing portal failed to open."))} className="rounded-2xl border border-sky-300 px-4 py-3 text-sm font-semibold text-sky-700">
                      Manage card in Stripe
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmation({
                        title: "Cancel plan at period end?",
                        description: "Damolix will keep the workspace active until the current billing period ends.",
                        actionLabel: "Schedule cancellation",
                        onConfirm: async () => {
                          setBusyAction("cancel-period");
                          try {
                            await cancelPlan(false);
                          } finally {
                            setBusyAction(null);
                          }
                        },
                      })
                    }
                    className="rounded-2xl border border-amber-300 px-4 py-3 text-sm font-semibold text-amber-700"
                  >
                    Cancel at period end
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmation({
                        title: "Cancel plan immediately?",
                        description: "This stops the paid subscription right away and can interrupt billing-backed features for the workspace.",
                        actionLabel: "Cancel immediately",
                        tone: "danger",
                        onConfirm: async () => {
                          setBusyAction("cancel-now");
                          try {
                            await cancelPlan(true);
                          } finally {
                            setBusyAction(null);
                          }
                        },
                      })
                    }
                    className="rounded-2xl border border-rose-300 px-4 py-3 text-sm font-semibold text-rose-700"
                  >
                    {busyAction === "cancel-now" ? "Canceling…" : "Cancel now"}
                  </button>
                  <button type="button" onClick={() => resumePlan().catch((error) => handleError(error, "Plan resume failed."))} className="rounded-2xl border border-emerald-300 px-4 py-3 text-sm font-semibold text-emerald-700">
                    Resume
                  </button>
                </>
              ) : null}
            </div>
          </div>
        </section>

        <section className="space-y-6">
          <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black text-slate-900">Connected Accounts</h2>
            <div className="mt-5 space-y-3">
              {settingsOverview?.connectedAccounts.length ? settingsOverview.connectedAccounts.map((account) => (
                <div key={account.platform} className="rounded-2xl bg-slate-50 p-4">
                  <p className="font-semibold text-slate-900">{account.label}</p>
                  <p className="mt-1 text-sm text-slate-600">{account.status}</p>
                  {account.actionUrl ? (
                    <a href={account.actionUrl} className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-sky-700">
                      Open provider
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  ) : null}
                </div>
              )) : <EmptyState title="No connected accounts" description="Connect channels and providers to unlock live delivery, webhooks, and sync workflows." />}
            </div>
          </div>

          <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-black text-slate-900">Integrations</h2>
                <p className="mt-2 text-sm text-slate-600">Live Meta integrations, webhook verification, and diagnostics.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href="/integrations" className="rounded-2xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700">Open integrations</Link>
                <Link href="/diagnostics/webhooks" className="rounded-2xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700">Webhook diagnostics</Link>
              </div>
            </div>
            <div className="mt-5 space-y-3">
              {settingsOverview?.integrations.map((integration) => (
                <div key={integration.platform} className="rounded-2xl bg-slate-50 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-900">{integration.label}</p>
                      <p className="mt-1 text-sm text-slate-600">{integration.status}</p>
                    </div>
                    <div className={`rounded-full px-3 py-1 text-xs font-semibold ${integration.webhookVerified ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                      {integration.webhookVerified ? "Verified" : "Pending"}
                    </div>
                  </div>
                  <p className="mt-3 text-sm text-slate-600">
                    Account {integration.accountId || "missing"} • Last sync {formatDate(integration.lastSuccessfulSyncAt, "never")}
                  </p>
                </div>
              )) || <EmptyState title="No integration data" description="Integration health will appear here after the backend reports connection status and webhook checks." />}
            </div>
          </div>

          <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-slate-900">API Keys</h2>
                <p className="mt-2 text-sm text-slate-600">Scoped workspace keys for server-to-server usage.</p>
              </div>
              <KeyRound className="h-5 w-5 text-slate-400" />
            </div>
            <form className="mt-5 grid gap-3" onSubmit={(event) => createApiKey(event).catch((error) => setMessage(error.message))}>
              <input className="rounded-2xl border border-slate-200 px-4 py-3" value={apiKeyLabel} onChange={(event) => setApiKeyLabel(event.target.value)} />
              <button className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white">Create API key</button>
            </form>
            <div className="mt-5 space-y-3">
              {settingsOverview?.apiKeys.length ? settingsOverview.apiKeys.map((item) => (
                <div key={item.id} className="rounded-2xl bg-slate-50 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-900">{item.label}</p>
                      <p className="mt-1 font-mono text-sm text-slate-600">{item.key_preview}</p>
                      <p className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                        {item.status} • Created {formatDate(item.created_at)}
                      </p>
                    </div>
                    {item.status !== "revoked" ? (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmation({
                            title: "Revoke API key?",
                            description: "Any clients using this key will lose access immediately.",
                            actionLabel: "Revoke key",
                            tone: "danger",
                            onConfirm: async () => {
                              setBusyAction(`revoke-key-${item.id}`);
                              try {
                                await revokeApiKey(item.id);
                              } finally {
                                setBusyAction(null);
                              }
                            },
                          })
                        }
                        className="rounded-2xl border border-rose-300 px-3 py-2 text-sm font-semibold text-rose-700"
                      >
                        {busyAction === `revoke-key-${item.id}` ? "Revoking…" : "Revoke"}
                      </button>
                    ) : null}
                  </div>
                </div>
              )) : <EmptyState title="No API keys yet" description="Create a production key for server-side integrations or external automation." />}
            </div>
          </div>

          <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black text-slate-900">Workspace</h2>
            <p className="mt-2 text-sm text-slate-600">
              {workspaceState?.currentWorkspace?.workspace
                ? `${workspaceState.currentWorkspace.workspace.name} • ${workspaceState.currentWorkspace.workspace.role}`
                : "No active workspace yet."}
            </p>
            <form className="mt-5 grid gap-3" onSubmit={(event) => createWorkspace(event).catch((error) => setMessage(error.message))}>
              <input className="rounded-2xl border border-slate-200 px-4 py-3" placeholder="Workspace name" value={createForm.name} onChange={(event) => setCreateForm({ ...createForm, name: event.target.value })} />
              <div className="grid gap-3 md:grid-cols-2">
                <select className="rounded-2xl border border-slate-200 px-4 py-3" value={createForm.account_type} onChange={(event) => setCreateForm({ ...createForm, account_type: event.target.value })}>
                  <option value="agency">Agency workspace</option>
                  <option value="individual">Individual workspace</option>
                </select>
                <select className="rounded-2xl border border-slate-200 px-4 py-3" value={createForm.currency_preference} onChange={(event) => setCreateForm({ ...createForm, currency_preference: event.target.value })}>
                  {CURRENCY_OPTIONS.map((currency) => <option key={currency} value={currency}>{currency}</option>)}
                </select>
              </div>
              <button className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white">Create workspace</button>
            </form>
          </div>

          <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black text-slate-900">Members and Clients</h2>
            <div className="mt-5 space-y-3">
              {workspaceState?.currentWorkspace?.members.map((member) => (
                <div key={member.user_id} className="flex items-center justify-between rounded-2xl bg-slate-50 p-4">
                  <div>
                    <p className="font-semibold text-slate-900">{member.name}</p>
                    <p className="text-sm text-slate-600">{member.email || "No email"} • {member.role}</p>
                  </div>
                  {canRemoveMembers && member.role !== "owner" ? (
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmation({
                          title: "Remove member?",
                          description: `${member.name || member.email || "This user"} will lose access to the current workspace.`,
                          actionLabel: "Remove member",
                          tone: "danger",
                          onConfirm: async () => {
                            setBusyAction(`remove-member-${member.user_id}`);
                            try {
                              await removeMember(member.user_id);
                            } finally {
                              setBusyAction(null);
                            }
                          },
                        })
                      }
                      className="rounded-2xl border border-rose-300 px-4 py-2 text-sm font-semibold text-rose-700"
                    >
                      {busyAction === `remove-member-${member.user_id}` ? "Removing…" : "Remove"}
                    </button>
                  ) : null}
                </div>
              )) || <EmptyState title="No members yet" description="Invite teammates to share campaigns, billing, and workspace management." />}
            </div>

            {canManageInvites ? (
              <form className="mt-5 grid gap-3" onSubmit={(event) => sendInvite(event).catch((error) => setMessage(error.message))}>
                <input className="rounded-2xl border border-slate-200 px-4 py-3" placeholder="teammate@example.com" value={inviteForm.email} onChange={(event) => setInviteForm({ ...inviteForm, email: event.target.value })} />
                <select className="rounded-2xl border border-slate-200 px-4 py-3" value={inviteForm.role} onChange={(event) => setInviteForm({ ...inviteForm, role: event.target.value })}>
                  <option value="admin">Admin</option>
                  <option value="manager">Manager</option>
                  <option value="member">Member</option>
                  <option value="viewer">Viewer</option>
                </select>
                <button className="rounded-2xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700">Send invite</button>
              </form>
            ) : null}

            {canManageInvites ? (
              <form className="mt-5 grid gap-3" onSubmit={(event) => createClient(event).catch((error) => setMessage(error.message))}>
                <input className="rounded-2xl border border-slate-200 px-4 py-3" placeholder="Client name" value={clientForm.name} onChange={(event) => setClientForm({ ...clientForm, name: event.target.value })} />
                <input className="rounded-2xl border border-slate-200 px-4 py-3" placeholder="Primary contact email" value={clientForm.primary_contact_email} onChange={(event) => setClientForm({ ...clientForm, primary_contact_email: event.target.value })} />
                <button className="rounded-2xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700">Add client</button>
              </form>
            ) : null}
          </div>

          <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-black text-slate-900">Audit Logs</h2>
                <p className="mt-2 text-sm text-slate-600">Recent account, workspace, and operational events.</p>
              </div>
              <ShieldCheck className="h-5 w-5 text-slate-400" />
            </div>
            <div className="mt-5 space-y-3">
              {settingsOverview?.auditLogs.length ? settingsOverview.auditLogs.slice(0, 12).map((item) => (
                <div key={item.id} className="rounded-2xl bg-slate-50 p-4">
                  <p className="font-semibold capitalize text-slate-900">{item.action_type.replace(/_/g, " ")}</p>
                  <p className="mt-1 text-sm text-slate-600">{item.note || `${item.scope} event`}</p>
                  <p className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">{formatDate(item.created_at)}</p>
                </div>
              )) : <EmptyState title="No audit events yet" description="Audit history will appear here as workspace settings, billing, and account actions change." />}
            </div>
          </div>

          <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-black text-slate-900">Data Export / Import</h2>
                <p className="mt-2 text-sm text-slate-600">Export workspace state as JSON or continue using the live CSV import flow.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => exportWorkspaceData().catch((error) => handleError(error, "Workspace export failed."))} className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white">
                  <Download className="h-4 w-4" />
                  Export data
                </button>
                <Link href="/import" className="rounded-2xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700">Open import</Link>
              </div>
            </div>
          </div>

          <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black text-slate-900">Legal</h2>
            <div className="mt-4 flex flex-wrap gap-3">
              <a href={settingsOverview?.legalLinks.privacy || "/privacy"} className="inline-flex items-center gap-2 rounded-2xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700">
                Privacy policy
                <ExternalLink className="h-4 w-4" />
              </a>
              <a href={settingsOverview?.legalLinks.terms || "/terms"} className="inline-flex items-center gap-2 rounded-2xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700">
                Terms
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </div>
        </section>
      </div>
      {refreshing ? <div className="mt-4"><InlineLoading label="Refreshing settings from the backend…" /></div> : null}
      <ConfirmationModal
        open={Boolean(confirmation)}
        title={confirmation?.title || ""}
        description={confirmation?.description || ""}
        confirmLabel={confirmation?.actionLabel || "Confirm"}
        tone={confirmation?.tone || "default"}
        busy={Boolean(busyAction)}
        onClose={() => setConfirmation(null)}
        onConfirm={async () => {
          if (!confirmation) return;
          try {
            await confirmation.onConfirm();
            setConfirmation(null);
          } catch (error) {
            handleError(error, "Action failed.");
          }
        }}
      />
    </AppShell>
  );
}
