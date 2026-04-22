"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Menu } from "lucide-react";
import Sidebar from "@/components/Sidebar";
import { fetchJson } from "@/lib/api";
import { clearStoredSession, getStoredSession, persistSession, type AuthSession } from "@/lib/auth";
import { PageSkeleton } from "@/components/ui/Feedback";

export default function AppShell({
  title,
  subtitle,
  children,
  actions,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [ready, setReady] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    const stored = getStoredSession();
    if (!stored) {
      router.replace("/auth");
      return;
    }

    setSession(stored);
    fetchJson<{ user: AuthSession["user"]; workspaces?: AuthSession["workspaces"]; currentWorkspace?: AuthSession["currentWorkspace"] }>("/auth/session")
      .then((payload) => {
        const nextSession = {
          ...stored,
          user: payload.user,
          dashboardPath: payload.user.dashboard_path,
          workspaces: payload.workspaces || [],
          currentWorkspace: payload.currentWorkspace || null,
        };
        persistSession(nextSession);
        setSession(nextSession);
      })
      .catch(() => {
        clearStoredSession();
        router.replace("/auth");
      })
      .finally(() => setReady(true));
  }, [router]);

  useEffect(() => {
    if (!session) return;
    document.documentElement.lang = session.user.language || "en";
    document.documentElement.dataset.theme = session.user.appearance_preferences?.theme || "light";
    document.documentElement.dataset.density = session.user.appearance_preferences?.density || "comfortable";
    document.documentElement.dataset.accent = session.user.appearance_preferences?.accent || "cyan";
  }, [session]);

  useEffect(() => {
    if (!session) return;
    if (!pathname.startsWith("/admin")) return;
    if (session.user.role === "platform_admin") return;
    router.replace(session.dashboardPath || session.user.dashboard_path || "/dashboard");
  }, [pathname, router, session]);

  async function logout() {
    try {
      await fetchJson("/auth/logout", { method: "POST" });
    } catch {}
    clearStoredSession();
    router.replace("/auth");
  }

  if (!ready || !session) {
    return (
      <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(14,165,233,0.14),_transparent_28%),linear-gradient(180deg,_#f8fafc_0%,_#eef2ff_100%)] px-6 py-8 lg:px-10">
        <div className="mx-auto max-w-7xl">
          <PageSkeleton cards={4} />
        </div>
      </div>
    );
  }

  const isMidnight = session.user.appearance_preferences?.theme === "midnight";
  const isCompact = session.user.appearance_preferences?.density === "compact";

  return (
    <div
      data-app-shell
      className={[
        "flex min-h-screen",
        isMidnight
          ? "bg-[radial-gradient(circle_at_top_left,_rgba(56,189,248,0.12),_transparent_26%),linear-gradient(180deg,_#020617_0%,_#0f172a_100%)] text-slate-100"
          : "bg-[radial-gradient(circle_at_top_left,_rgba(14,165,233,0.14),_transparent_28%),linear-gradient(180deg,_#f8fafc_0%,_#eef2ff_100%)]",
      ].join(" ")}
    >
      <Sidebar
        userName={session.user.name}
        userImage={session.user.avatar_url}
        isPlatformAdmin={session.user.role === "platform_admin"}
        workspaces={session.workspaces || []}
        currentWorkspaceId={session.currentWorkspace?.workspace?.id || session.user.active_workspace_id || null}
        dashboardHref={session.dashboardPath || session.user.dashboard_path || "/dashboard"}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />
      <main className={`min-w-0 flex-1 ${isCompact ? "px-4 py-5 lg:px-6" : "px-4 py-5 sm:px-6 sm:py-8 lg:px-10"}`}>
        <div className="mx-auto max-w-7xl">
          <div className={`mb-4 flex items-center justify-between rounded-[1.75rem] border lg:hidden ${isMidnight ? "border-white/14 bg-slate-950/78" : "border-slate-200/90 bg-white/96"} px-4 py-3 shadow-[0_18px_48px_rgba(15,23,42,0.12)] backdrop-blur`}>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-sky-700">Damolix</p>
              <p className={`text-sm font-semibold ${isMidnight ? "text-white" : "text-slate-900"}`}>{title}</p>
            </div>
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl border ${isMidnight ? "border-white/18 text-slate-50" : "border-slate-300 text-slate-800"}`}
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
          <div className={`mb-8 flex flex-col gap-4 rounded-[2rem] border ${isMidnight ? "border-white/14 bg-slate-950/78" : "border-slate-200/90 bg-white/96"} ${isCompact ? "p-4" : "p-6"} shadow-[0_24px_70px_rgba(15,23,42,0.12)] backdrop-blur sm:flex-row sm:items-end sm:justify-between`}>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-sky-700">
                Damolix
              </p>
              <h1 className={`mt-2 text-3xl font-black tracking-tight ${isMidnight ? "text-white" : "text-slate-900"}`}>
                {title}
              </h1>
              {subtitle ? <p className={`mt-2 max-w-2xl text-sm leading-7 ${isMidnight ? "text-slate-100" : "text-slate-800"}`}>{subtitle}</p> : null}
            </div>
            <div className="flex flex-wrap gap-3">
              {actions}
              <button type="button" onClick={logout} className={`rounded-2xl border px-4 py-3 text-sm font-semibold ${isMidnight ? "border-white/20 bg-white/[0.08] text-slate-50" : "border-slate-300 bg-white text-slate-900"}`}>
                Logout
              </button>
            </div>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
