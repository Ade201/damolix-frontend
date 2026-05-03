"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Mail,
  MessageCircleMore,
  BriefcaseBusiness,
  RefreshCcw,
  ExternalLink,
  Upload,
  UserCircle2,
  LogOut,
  Download,
  KeyRound,
} from "lucide-react";

import { useSearchParams } from "next/navigation";

import { useRouter } from "next/navigation";

import AppShell from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import { EmptyState, PageSkeleton } from "@/components/ui/Feedback";

import { fetchJson } from "@/lib/api";
import {
  clearStoredSession,
  getStoredSession,
  persistSession,
  type AuthSession,
  type WorkspaceContext,
  type WorkspaceSummary,
} from "@/lib/auth";

import { listPlatforms } from "@/lib/platforms";

/* -------------------------------------------------- */
/* TYPES */
/* -------------------------------------------------- */

type Account = {
  platform: string;
  label: string;
  connected: boolean;
  status: string;
  actionUrl: string | null;
};

type WorkspacePayload = {
  workspaces: WorkspaceSummary[];
  currentWorkspace: WorkspaceContext | null;
  user?: AuthSession["user"];
};

type SettingsOverview = {
  user: AuthSession["user"];
  connectedAccounts: Account[];
  legalLinks: {
    privacy: string;
    terms: string;
  };
};

/* -------------------------------------------------- */
/* COMPONENT */
/* -------------------------------------------------- */

export default function SettingsCenter() {
  const SearchParams = useSearchParams();
  const router = useRouter();
  const { showToast } = useToast();

  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const platforms = useMemo(() => listPlatforms(), []);

  const [settingsOverview, setSettingsOverview] =
    useState<SettingsOverview | null>(null);

  const [workspaceState, setWorkspaceState] = useState<WorkspacePayload | null>(
    null,
  );

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  /* -------------------------------------------------- */
  /* ROLE PERMISSIONS */
  /* -------------------------------------------------- */

  const role = workspaceState?.currentWorkspace?.workspace?.role || "viewer";

  const isAdmin = role === "owner" || role === "admin";

  /* -------------------------------------------------- */
  /* LOAD PAGE */
  /* -------------------------------------------------- */

  async function loadPage() {
    try {
      setRefreshing(true);

      const workspace = await fetchJson<WorkspacePayload>("/workspaces");

      const overview = await fetchJson<SettingsOverview>("/settings/overview");

      setWorkspaceState(workspace);
      setSettingsOverview(overview);

      const stored = getStoredSession();

      if (stored) {
        persistSession({
          ...stored,
          user: workspace.user || stored.user,
          workspaces: workspace.workspaces,
          currentWorkspace: workspace.currentWorkspace,
        });
      }
    } catch {
      showToast({
        tone: "error",
        title: "Failed to load settings",
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadPage();
  }, [SearchParams]);

  /* -------------------------------------------------- */
  /* LOGOUT */
  /* -------------------------------------------------- */

  async function logout() {
    try {
      await fetchJson("/auth/logout", {
        method: "POST",
      });
    } catch {}

    clearStoredSession();
    router.replace("/auth");
  }

  /* -------------------------------------------------- */
  /* AVATAR */
  /* -------------------------------------------------- */

  async function uploadAvatar(file: File | null) {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showToast({
        tone: "error",
        title: "Invalid image file",
      });
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      showToast({
        tone: "error",
        title: "Image must be under 2MB",
      });
      return;
    }

    showToast({
      tone: "success",
      title: "Avatar ready to save",
    });
  }

  /* -------------------------------------------------- */
  /* CONNECT SOCIAL */
  /* -------------------------------------------------- */

  async function connectPlatform(platform: string) {
    try {
      const workspaceId = workspaceState?.currentWorkspace?.workspace?.id;

      const API = process.env.NEXT_PUBLIC_API_BASE_URL;

      window.location.href = `${API}/integrations/${platform}/start?workspaceId=${workspaceId}`;
    } catch {
      showToast({
        tone: "error",
        title: "Connection failed",
      });
    }
  }

  /* -------------------------------------------------- */
  /* DISCONNECT SOCIAL */
  /* -------------------------------------------------- */

  async function disconnectPlatform(platform: string) {
    try {
      await fetchJson(`/settings/accounts/${platform}/disconnect`, {
        method: "POST",
      });

      showToast({
        tone: "success",
        title: `${platform} disconnected`,
      });

      loadPage();
    } catch {
      showToast({
        tone: "error",
        title: "Disconnect failed",
      });
    }
  }

  /* -------------------------------------------------- */
  /* LOADING */
  /* -------------------------------------------------- */

  if (loading) {
    return (
      <AppShell title="Settings">
        <PageSkeleton cards={4} />
      </AppShell>
    );
  }

  /* -------------------------------------------------- */
  /* UI */
  /* -------------------------------------------------- */

  return (
    <AppShell
      title="Settings"
      subtitle="Manage workspace profile, integrations, and access"
      actions={
        <button onClick={loadPage} className="damolix-button-secondary">
          <RefreshCcw
            className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
          />
          Refresh
        </button>
      }
    >
      {/* PROFILE */}

      <section className="space-y-4">
        <div className="flex items-center gap-4">
          <UserCircle2 size={32} />

          <div>
            <p className="font-semibold">{settingsOverview?.user.name}</p>

            <p className="text-sm text-slate-500">
              Active workspace:
              {workspaceState?.currentWorkspace?.workspace?.name}
            </p>
          </div>

          <button
            onClick={logout}
            className="ml-auto damolix-button-secondary text-rose-700"
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>

        <input
          ref={avatarInputRef}
          hidden
          type="file"
          accept="image/*"
          onChange={(e) => uploadAvatar(e.target.files?.[0] || null)}
        />

        <button
          onClick={() => avatarInputRef.current?.click()}
          className="damolix-button-secondary"
        >
          <Upload size={16} />
          Upload avatar
        </button>
      </section>

      {/* CONNECTED ACCOUNTS */}

      <section className="mt-10 space-y-4">
        <h2 className="font-semibold">Connected accounts</h2>

        {settingsOverview?.connectedAccounts?.length ? (
          settingsOverview.connectedAccounts.map((account) => {
            const connectUrl =
              account.actionUrl || `/integrations/connect/${account.platform}`;

            return (
              <div
                key={account.platform}
                className="rounded-xl border p-4 flex justify-between items-center"
              >
                <div>
                  <p className="font-semibold">{account.label}</p>

                  <p className="text-xs text-slate-500">
                    {account.connected
                      ? "Connected"
                      : account.status || "Available to connect"}
                  </p>
                </div>

                {!account.connected ? (
                  <button
                    onClick={() => connectPlatform(account.platform)}
                    className="damolix-button-secondary"
                  >
                    Connect
                  </button>
                ) : (
                  isAdmin && (
                    <button
                      onClick={() => disconnectPlatform(account.platform)}
                      className="damolix-button-secondary text-rose-700"
                    >
                      Disconnect
                    </button>
                  )
                )}
              </div>
            );
          })
        ) : (
          <EmptyState
            title="No connected accounts"
            description="Connect LinkedIn, WhatsApp, or Email to start outreach."
          />
        )}
      </section>

      {/* INTEGRATIONS */}

      <section className="mt-8 flex gap-4">
        <Link href="/integrations" className="damolix-button-secondary">
          Open integrations
        </Link>

        {isAdmin && (
          <Link
            href="/diagnostics/webhooks"
            className="damolix-button-secondary"
          >
            Webhook diagnostics
          </Link>
        )}
      </section>

      {/* API KEYS */}

      {isAdmin && (
        <section className="mt-8">
          <button className="damolix-button-primary">
            <KeyRound size={16} />
            Create API key
          </button>
        </section>
      )}

      {/* EXPORT */}

      <section className="mt-8 flex gap-4">
        <button className="damolix-button-primary">
          <Download size={16} />
          Export workspace data
        </button>

        <Link href="/import" className="damolix-button-secondary">
          Open import center
        </Link>
      </section>

      {/* LEGAL */}

      <section className="mt-8 flex gap-4">
        <a
          href={settingsOverview?.legalLinks.privacy || "/privacy"}
          className="damolix-button-secondary"
        >
          Privacy
          <ExternalLink size={14} />
        </a>

        <a
          href={settingsOverview?.legalLinks.terms || "/terms"}
          className="damolix-button-secondary"
        >
          Terms
          <ExternalLink size={14} />
        </a>
      </section>
    </AppShell>
  );
}
