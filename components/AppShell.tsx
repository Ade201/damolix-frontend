"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ChevronDown,
  Command,
  LogOut,
  Menu,
  Search,
  Settings2,
  UserCircle2,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import BottomNav from "@/components/ui/BottomNav";
import FadeIn from "@/components/ui/FadeIn";
import HoverLift from "@/components/ui/HoverLift";
import Inline from "@/components/ui/Inline";
import PressScale from "@/components/ui/PressScale";
import Stack from "@/components/ui/Stack";
import Surface from "@/components/ui/Surface";
import Sidebar, { buildNavGroups } from "@/components/Sidebar";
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
      <div className="min-h-screen px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <PageSkeleton cards={4} />
        </div>
      </div>
    );
  }

  const workspaceName = session.currentWorkspace?.workspace?.name || session.workspaces?.find((item) => item.is_active)?.name || "Damolix workspace";
  const workspaceRole = session.currentWorkspace?.workspace?.role || session.workspaces?.find((item) => item.is_active)?.role || null;
  const workspacePlan = session.currentWorkspace?.workspace?.plan_code || session.workspaces?.find((item) => item.is_active)?.plan_code || null;
  const isPlatformAdmin = session.user.role === "platform_admin";
  const dashboardHref = session.dashboardPath || session.user.dashboard_path || "/dashboard";
  const navGroups = buildNavGroups(dashboardHref, isPlatformAdmin);
  const bottomNavItems = [
    { href: dashboardHref, label: "Overview", icon: navGroups[0].icon },
    { href: navGroups[1]?.items[0]?.href || "/campaigns", label: "Pipeline", icon: navGroups[1].icon },
    { href: navGroups[2]?.items[0]?.href || "/leads", label: "Data", icon: navGroups[2].icon },
    { href: navGroups[3]?.items[0]?.href || "/analytics", label: "Insight", icon: navGroups[3].icon },
    { href: "/settings", label: "Settings", icon: Settings2 },
  ];

  return (
    <div data-app-shell className="min-h-screen bg-[radial-gradient(circle_at_top,rgba(91,124,250,0.09),transparent_26%),linear-gradient(180deg,#f6f8fc,#eef3f9)]">
      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        <Sidebar
          userName={session.user.name}
          userImage={session.user.avatar_url}
          isPlatformAdmin={isPlatformAdmin}
          workspaces={session.workspaces || []}
          currentWorkspaceId={session.currentWorkspace?.workspace?.id || session.user.active_workspace_id || null}
          dashboardHref={dashboardHref}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />

        <main className="min-w-0 flex-1 px-3 pb-28 pt-3 sm:px-4 lg:px-4 lg:pb-8 lg:pt-4">
          <div className="mx-auto max-w-[1180px]">
            <div className="mb-4 lg:hidden">
              <Surface radius={24} shadow="soft" className="px-4 py-3">
                <Inline justify="space-between" align="center" wrap={false} gap={12}>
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
                  <PressScale
                    type="button"
                    onClick={() => setMobileSidebarOpen(true)}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-[18px] border border-slate-200 bg-white text-slate-900"
                    aria-label="Open navigation"
                  >
                    <Menu className="h-5 w-5" />
                  </PressScale>
                </Inline>
              </Surface>
            </div>

            <FadeIn>
              <Surface radius={32} shadow="medium" className="overflow-visible">
                <Stack gap={24}>
                  <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                    <div className="min-w-0">
                      <Inline gap={8} className="mb-3">
                        <span className="damolix-pill-dark">{workspaceName}</span>
                        {workspacePlan ? <span className="damolix-pill">{workspacePlan}</span> : null}
                        {workspaceRole ? <span className="damolix-pill-success">{workspaceRole}</span> : null}
                        {isPlatformAdmin ? <span className="damolix-pill-warning">Platform admin</span> : null}
                      </Inline>
                      <h1 className="text-[32px] font-bold tracking-[-0.05em] text-slate-950 sm:text-[40px]">{title}</h1>
                      <p className="mt-3 max-w-[72ch] text-sm leading-7 text-slate-600 sm:text-base">{subtitle || "Operational visibility and workspace controls in a premium command surface."}</p>
                    </div>

                    <Stack gap={12} className="xl:min-w-[360px]">
                      <HoverLift>
                        <button
                          type="button"
                          className="flex w-full items-center gap-3 rounded-[20px] border border-slate-200/90 bg-white/88 px-4 py-3 text-left text-sm text-slate-500 shadow-[0_12px_30px_rgba(15,23,42,0.06)]"
                        >
                          <Search className="h-4 w-4 text-slate-400" />
                          <span className="min-w-0 flex-1 truncate">Search campaigns, leads, insights, and settings</span>
                          <span className="hidden items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-500 sm:inline-flex">
                            <Command className="h-3 w-3" />
                            K
                          </span>
                        </button>
                      </HoverLift>

                      <Inline justify="space-between" align="center" gap={12}>
                        <Inline gap={12}>
                          <PressScale type="button" className="inline-flex h-11 w-11 items-center justify-center rounded-[18px] border border-slate-200 bg-white text-slate-700 shadow-sm">
                            <Bell className="h-4 w-4" />
                          </PressScale>
                          {actions ? <div className="hidden sm:flex sm:flex-wrap sm:items-center sm:gap-3">{actions}</div> : null}
                        </Inline>

                        <div className="relative">
                          <PressScale
                            type="button"
                            onClick={() => setAccountMenuOpen((current) => !current)}
                            className="inline-flex items-center gap-3 rounded-[20px] border border-slate-200 bg-white px-3 py-2.5 text-left text-slate-900 shadow-sm"
                            aria-expanded={accountMenuOpen}
                            aria-haspopup="menu"
                          >
                            <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-[16px] bg-slate-100 text-sm font-bold text-slate-950">
                              {session.user.avatar_url ? (
                                <img src={session.user.avatar_url} alt={`${session.user.name} avatar`} className="h-full w-full object-cover" />
                              ) : (
                                <UserCircle2 className="h-5 w-5" />
                              )}
                            </div>
                            <div className="hidden min-w-0 sm:block">
                              <p className="truncate text-sm font-semibold text-slate-950">{session.user.name}</p>
                              <p className="truncate text-xs text-slate-500">{session.user.email || "Account menu"}</p>
                            </div>
                            <ChevronDown className={accountMenuOpen ? "h-4 w-4 rotate-180 text-slate-500 transition" : "h-4 w-4 text-slate-500 transition"} />
                          </PressScale>

                          {accountMenuOpen ? (
                            <Surface
                              as="div"
                              radius={24}
                              shadow="elevated"
                              className="absolute right-0 top-[calc(100%+12px)] z-30 w-[290px] p-2"
                              role="menu"
                            >
                              <div className="rounded-[18px] bg-slate-50 px-4 py-3">
                                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">Damolix account</p>
                                <p className="mt-2 text-sm font-semibold text-slate-950">{session.user.name}</p>
                                <p className="mt-1 text-sm text-slate-500">{workspaceName}</p>
                              </div>
                              <div className="mt-2 grid gap-1">
                                <PressScale
                                  type="button"
                                  onClick={() => router.push("/settings")}
                                  className="inline-flex items-center gap-3 rounded-[16px] px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-100"
                                >
                                  <Settings2 className="h-4 w-4 text-slate-500" />
                                  Profile & settings
                                </PressScale>
                                <PressScale
                                  type="button"
                                  onClick={logout}
                                  className="inline-flex items-center gap-3 rounded-[16px] px-4 py-3 text-sm font-semibold text-rose-700 hover:bg-rose-50"
                                >
                                  <LogOut className="h-4 w-4" />
                                  Logout
                                </PressScale>
                              </div>
                            </Surface>
                          ) : null}
                        </div>
                      </Inline>

                      {actions ? <div className="flex sm:hidden">{actions}</div> : null}
                    </Stack>
                  </div>
                </Stack>
              </Surface>
            </FadeIn>

            <div className="mt-6 min-w-0">{children}</div>
          </div>
        </main>
      </div>

      <BottomNav items={bottomNavItems} />
    </div>
  );
}
