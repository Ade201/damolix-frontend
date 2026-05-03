"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";

import {
  Bell,
  ChevronDown,
  Command,
  LogOut,
  Search,
  Settings2,
  UserCircle2,
} from "lucide-react";

import Sidebar, { buildNavGroups } from "@/components/Sidebar";
import BottomNav from "@/components/ui/BottomNav";

import { fetchJson } from "@/lib/api";
import {
  clearStoredSession,
  getStoredSession,
  persistSession,
  type AuthSession,
} from "@/lib/auth";

import { PageSkeleton } from "@/components/ui/Feedback";
import { cx } from "@/components/ui/cx";

const SIDEBAR_STORAGE_KEY = "outreach-sidebar-collapsed";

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

  const [session, setSession] = useState<AuthSession | null>(null);
  const [ready, setReady] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  /* =========================
     SESSION LOAD
  ========================= */

  useEffect(() => {
    const stored = getStoredSession();

    if (!stored) {
      router.replace("/auth");
      return;
    }

    setSession(stored);

    fetchJson("/auth/session")
      .then((payload: any) => {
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

  /* =========================
     SIDEBAR STATE (DESKTOP ONLY)
  ========================= */

  useEffect(() => {
    const syncSidebarState = () => {
      const stored =
        localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1";

      setSidebarCollapsed(stored);
    };

    syncSidebarState();

    window.addEventListener("sidebar-toggle", syncSidebarState);

    return () =>
      window.removeEventListener("sidebar-toggle", syncSidebarState);
  }, []);

  /* =========================
     APPLY USER SETTINGS
  ========================= */

  useEffect(() => {
    if (!session) return;

    document.documentElement.lang =
      session.user.language || "en";

    document.documentElement.dataset.theme =
      session.user.appearance_preferences?.theme || "light";
  }, [session]);

  /* =========================
     LOGOUT
  ========================= */

  async function logout() {
    try {
      await fetchJson("/auth/logout", {
        method: "POST",
      });
    } catch {}

    clearStoredSession();
    router.replace("/auth");
  }

  /* =========================
     LOADING STATE
  ========================= */

  if (!ready || !session) {
    return (
      <div className="min-h-screen p-6">
        <PageSkeleton cards={4} />
      </div>
    );
  }

  /* =========================
     CONTEXT
  ========================= */

  const isPlatformAdmin =
    session.user.role === "platform_admin";

  const dashboardHref =
    session.dashboardPath ||
    session.user.dashboard_path ||
    "/dashboard";

  const navGroups = buildNavGroups(
    dashboardHref,
    isPlatformAdmin
  );

  /* =========================
     MOBILE NAV ITEMS
  ========================= */

  const bottomNavItems = [
    {
      href: dashboardHref,
      label: "Overview",
      icon:
        navGroups[0]?.items[0]?.icon ||
        Settings2,
    },
    {
      href: "/campaigns",
      label: "Pipeline",
      icon:
        navGroups[0]?.items[1]?.icon ||
        Settings2,
    },
    {
      href: "/leads",
      label: "Data",
      icon:
        navGroups[0]?.items[4]?.icon ||
        Settings2,
    },
    {
      href: "/analytics",
      label: "Insights",
      icon:
        navGroups[1]?.items[0]?.icon ||
        Settings2,
    },
    {
      href: "/settings",
      label: "Settings",
      icon: Settings2,
    },
  ];

  /* =========================
     LAYOUT
  ========================= */

  return (
    <div
      className={cx(
        "min-h-screen bg-neutral-100 transition-[padding-left] duration-200",

        // 👇 sidebar spacing ONLY on desktop
        sidebarCollapsed
          ? "lg:pl-[72px]"
          : "lg:pl-[240px]"
      )}
    >
      {/* =========================
          SIDEBAR (DESKTOP ONLY)
      ========================= */}

      <div className="hidden lg:block">
        <Sidebar
          userName={session.user.name}
          userImage={session.user.avatar_url}
          isPlatformAdmin={isPlatformAdmin}
          workspaces={session.workspaces || []}
          currentWorkspaceId={
            session.currentWorkspace?.workspace?.id ||
            session.user.active_workspace_id ||
            null
          }
          dashboardHref={dashboardHref}
        />
      </div>

      {/* =========================
          HEADER
      ========================= */}

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-neutral-200 bg-white px-6 py-4">
        <div className="flex items-center gap-4">
          {/* ❌ NO MOBILE MENU BUTTON */}

          <div>
            <h1 className="text-[22px] font-semibold tracking-tight">
              {title}
            </h1>

            {subtitle && (
              <p className="text-sm text-neutral-500">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button className="hidden md:flex items-center gap-2 rounded-md border border-neutral-200 px-3 py-2 text-sm text-neutral-500 hover:bg-neutral-50">
            <Search size={16} />
            Search
            <span className="ml-2 flex items-center gap-1 rounded border bg-neutral-100 px-1.5 text-[11px]">
              <Command size={12} />K
            </span>
          </button>

          {actions}

          <button>
            <Bell size={18} />
          </button>

          <div className="relative">
            <button
              onClick={() =>
                setAccountMenuOpen((v) => !v)
              }
              className="flex items-center gap-2"
            >
              <UserCircle2 size={22} />
              <ChevronDown size={14} />
            </button>

            {accountMenuOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-md border border-neutral-200 bg-white shadow-lg">
                <button
                  onClick={() =>
                    router.push("/settings")
                  }
                  className="flex w-full items-center gap-2 px-4 py-2 text-sm hover:bg-neutral-50"
                >
                  <Settings2 size={14} />
                  Profile & settings
                </button>

                <button
                  onClick={logout}
                  className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                >
                  <LogOut size={14} />
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* =========================
          PAGE CONTENT
      ========================= */}

      <main className="p-6 max-w-[1200px] mx-auto pb-24 lg:pb-6">
        {children}
      </main>

      {/* =========================
          MOBILE NAV (ONLY MOBILE)
      ========================= */}

      <div className="lg:hidden">
        <BottomNav items={bottomNavItems} />
      </div>
    </div>
  );
}