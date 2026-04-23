"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Bell, ChevronDown, LogOut, Menu, Search, Settings2, UserCircle2 } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import Sidebar from "@/components/Sidebar";
import { fetchJson } from "@/lib/api";
import { clearStoredSession, getStoredSession, persistSession, type AuthSession } from "@/lib/auth";
import { PageSkeleton } from "@/components/ui/Feedback";
import { ShellSection } from "@/components/ui/DamolixPrimitives";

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
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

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

  useEffect(() => {
    setAccountMenuOpen(false);
  }, [pathname]);

  async function logout() {
    try {
      await fetchJson("/auth/logout", { method: "POST" });
    } catch {}
    clearStoredSession();
    router.replace("/auth");
  }

  if (!ready || !session) {
    return (
      <div className="min-h-screen px-6 py-8 lg:px-10">
        <div className="mx-auto max-w-7xl">
          <PageSkeleton cards={4} />
        </div>
      </div>
    );
  }

  const workspaceName = session.currentWorkspace?.workspace?.name || session.workspaces?.find((item) => item.is_active)?.name || "Damolix workspace";
  const isPlatformAdmin = session.user.role === "platform_admin";

  return (
    <div
      data-app-shell
      className="flex min-h-screen bg-[#f4f7fb]"
    >
      <Sidebar
        userName={session.user.name}
        userImage={session.user.avatar_url}
        isPlatformAdmin={isPlatformAdmin}
        workspaces={session.workspaces || []}
        currentWorkspaceId={session.currentWorkspace?.workspace?.id || session.user.active_workspace_id || null}
        dashboardHref={session.dashboardPath || session.user.dashboard_path || "/dashboard"}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-4 flex items-center justify-between gap-3 rounded-[1.9rem] border border-slate-200 bg-white px-4 py-3 shadow-[0_20px_60px_rgba(15,23,42,0.08)] lg:hidden">
            <BrandLogo
              src="/assets/logo/damolix-logo-128.png"
              size={128}
              priority
              imageClassName="h-10 w-10"
              label="Damolix"
              labelClassName="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5b7cfa]"
              subtitle={title}
              subtitleClassName="text-sm font-semibold text-slate-900"
            />
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-900"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>

          <header className="mb-7 flex flex-col gap-5 rounded-[2rem] border border-slate-200 bg-white p-5 shadow-[0_24px_70px_rgba(15,23,42,0.08)] lg:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="damolix-pill-dark">{workspaceName}</span>
                {isPlatformAdmin ? <span className="damolix-pill">Platform admin</span> : null}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="hidden items-center gap-2 rounded-2xl border border-slate-200/80 bg-white/90 px-4 py-3 text-sm text-slate-500 shadow-sm md:flex">
                  <Search className="h-4 w-4 text-slate-400" />
                  Search pages, campaigns, leads, and settings
                </div>
                <button type="button" className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200/80 bg-white/90 text-slate-700 shadow-sm">
                  <Bell className="h-4 w-4" />
                </button>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setAccountMenuOpen((current) => !current)}
                    className="inline-flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-left text-slate-900 shadow-sm transition hover:border-slate-300 hover:bg-white"
                    aria-expanded={accountMenuOpen}
                    aria-haspopup="menu"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-sm font-black text-slate-950 shadow-sm">
                      {session.user.avatar_url ? (
                        // DAMOLIX LOGO SLOT
                        // RECOMMENDED SIZE: 96x96px square avatar/logo asset
                        // REPLACE WITH FINAL BRAND ASSET
                        <img src={session.user.avatar_url} alt={`${session.user.name} avatar`} className="h-full w-full rounded-2xl object-cover" />
                      ) : (
                        <UserCircle2 className="h-5 w-5" />
                      )}
                    </div>
                    <div className="hidden min-w-0 sm:block">
                      <p className="truncate text-sm font-semibold text-slate-950">{session.user.name}</p>
                      <p className="truncate text-xs text-slate-500">{session.user.email || "Account menu"}</p>
                    </div>
                    <ChevronDown className={`h-4 w-4 text-slate-500 transition ${accountMenuOpen ? "rotate-180" : ""}`} />
                  </button>

                  {accountMenuOpen ? (
                    <div className="absolute right-0 top-[calc(100%+0.75rem)] z-30 w-[280px] rounded-[1.6rem] border border-slate-200 bg-white p-2 shadow-[0_28px_80px_rgba(15,23,42,0.16)]">
                      <div className="rounded-[1.2rem] bg-slate-50 px-4 py-3">
                        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Damolix account</p>
                        <p className="mt-2 text-sm font-semibold text-slate-950">{session.user.name}</p>
                        <p className="mt-1 text-sm text-slate-500">{workspaceName}</p>
                      </div>
                      <div className="mt-2 grid gap-1">
                        <button
                          type="button"
                          onClick={() => router.push("/settings")}
                          className="inline-flex items-center gap-3 rounded-[1.1rem] px-4 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-100"
                        >
                          <Settings2 className="h-4 w-4 text-slate-500" />
                          Profile & settings
                        </button>
                        <button
                          type="button"
                          onClick={logout}
                          className="inline-flex items-center gap-3 rounded-[1.1rem] px-4 py-3 text-sm font-semibold text-rose-700 transition hover:bg-rose-50"
                        >
                          <LogOut className="h-4 w-4" />
                          Logout
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <ShellSection
                eyebrow="Damolix workspace"
                title={title}
                description={subtitle || "Operational visibility, execution controls, and backend-backed product state in one place."}
              />
              <div className="flex flex-wrap items-center gap-3">
                {actions}
              </div>
            </div>
          </header>

          <div className="space-y-6">{children}</div>
        </div>
      </main>
    </div>
  );
}
