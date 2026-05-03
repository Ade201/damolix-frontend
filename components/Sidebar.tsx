"use client";

import { useEffect, useMemo, useState, type ComponentType } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  BriefcaseBusiness,
  ChevronsLeft,
  ChevronsRight,
  CircleUserRound,
  FileText,
  Home,
  LayoutDashboard,
  Settings2,
  ShieldCheck,
  Sparkles,
  Upload,
  UserRound,
  Users,
  Webhook,
  X,
} from "lucide-react";

import BrandLogo from "@/components/BrandLogo";
import PressScale from "@/components/ui/PressScale";
import { cx } from "@/components/ui/cx";

import { fetchJson } from "@/lib/api";
import {
  getStoredSession,
  persistSession,
  type WorkspaceContext,
  type WorkspaceSummary,
} from "@/lib/auth";

type SidebarProps = {
  userName?: string;
  userImage?: string | null;
  isPlatformAdmin?: boolean;
  workspaces?: WorkspaceSummary[];
  currentWorkspaceId?: number | null;
  dashboardHref?: string;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
};

type NavItem = {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
};

type GroupItem = {
  key: string;
  label: string;
  items: NavItem[];
};

const STORAGE_KEY = "outreach-sidebar-collapsed";

export function buildNavGroups(
  dashboardHref: string,
  isPlatformAdmin = false,
): GroupItem[] {
  return [
    {
      key: "primary",
      label: "Workspace",
      items: [
        { href: dashboardHref, label: "Overview", icon: Home },
        { href: "/campaigns/list", label: "Pipeline", icon: LayoutDashboard },
        { href: "/campaigns", label: "Campaign Studio", icon: Sparkles },
        { href: "/campaigns/list", label: "Campaign Registry", icon: FileText },
        { href: "/leads", label: "Lead Intelligence", icon: Users },
        { href: "/import", label: "Import Center", icon: Upload },
      ],
    },
    {
      key: "insights",
      label: "Insights",
      items: [
        { href: "/analytics", label: "Analytics", icon: BarChart3 },
        { href: "/activity", label: "Activity Stream", icon: Activity },
      ],
    },
    {
      key: "operations",
      label: "Operations",
      items: [
        {
          href: "/integrations",
          label: "Integrations",
          icon: BriefcaseBusiness,
        },
        {
          href: "/diagnostics/webhooks",
          label: "Webhook Diagnostics",
          icon: Webhook,
        },
        ...(isPlatformAdmin
          ? [
              {
                href: "/admin/overview",
                label: "Admin Overview",
                icon: ShieldCheck,
              },
              {
                href: "/admin/users",
                label: "User Directory",
                icon: Users,
              },
              {
                href: "/admin/activity",
                label: "Admin Activity",
                icon: ShieldCheck,
              },
            ]
          : []),
      ],
    },
    {
      key: "account",
      label: "Account",
      items: [
        { href: "/settings", label: "Profile", icon: UserRound },
        { href: "/settings/billing", label: "Settings", icon: Settings2 },
      ],
    },
  ];
}

function isHrefActive(pathname: string, href: string) {
  const base = href.split("#")[0];
  if (base === "/") return pathname === "/";
  if (pathname === base) return true;
  return pathname.startsWith(`${base}/`);
}

export default function Sidebar({
  userName = "there",
  userImage = null,
  isPlatformAdmin = false,
  workspaces = [],
  currentWorkspaceId = null,
  dashboardHref = "/dashboard",
  mobileOpen = false,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const navGroups = useMemo(
    () => buildNavGroups(dashboardHref, isPlatformAdmin),
    [dashboardHref, isPlatformAdmin],
  );

  const [collapsed, setCollapsed] = useState(false);

  const activeWorkspace =
    workspaces.find(
      (workspace) => Number(workspace.id) === Number(currentWorkspaceId),
    ) ||
    workspaces.find((workspace) => workspace.is_active) ||
    null;

  const compact = collapsed && !mobileOpen;

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored !== null) setCollapsed(stored === "1");
  }, []);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, collapsed ? "1" : "0");
  }, [collapsed]);

  function closeMobileIfNeeded() {
    onCloseMobile?.();
  }

  async function switchWorkspace(workspaceId: number) {
    const payload = await fetchJson<{
      user: { dashboard_path: string; active_workspace_id: number | null };
      workspaces: WorkspaceSummary[];
      currentWorkspace: WorkspaceContext | null;
      dashboardPath: string;
    }>("/workspaces/switch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workspaceId }),
    });

    const stored = getStoredSession();

    if (stored) {
      persistSession({
        ...stored,
        user: {
          ...stored.user,
          active_workspace_id:
            payload.currentWorkspace?.workspace?.id || workspaceId,
          dashboard_path: payload.dashboardPath,
        },
        workspaces: payload.workspaces,
        currentWorkspace: payload.currentWorkspace,
        dashboardPath: payload.dashboardPath,
      });
    }

    closeMobileIfNeeded();
    router.refresh();
  }

  return (
    <>
      <aside
        className={cx(
          "fixed inset-y-0 left-0 z-50 transition-transform",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
          compact ? "w-[72px]" : "w-[240px]",
        )}
      >
        <div className="flex h-full flex-col bg-neutral-950 border-r border-white/6 shadow-[inset_-1px_0_0_rgba(255,255,255,0.04)] text-white">
          {/* HEADER */}
          <div className="flex items-center justify-between px-4 py-4">
            <Link href="/" className="flex items-center gap-3">
              <BrandLogo
                src="/assets/logo/damolix-logo-128.png"
                size={128}
                imageClassName="h-9 w-9"
              />
              {!compact && (
                <span className="text-sm font-semibold tracking-tight">
                  Damolix
                </span>
              )}
            </Link>

            <PressScale
              type="button"
              onClick={() =>
                setCollapsed((v) => {
                  const next = !v;

                  localStorage.setItem(
                    "outreach-sidebar-collapsed",
                    next ? "1" : "0",
                  );

                  window.dispatchEvent(new Event("sidebar-toggle"));

                  return next;
                })
              }
              className="hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-md hover:bg-white/5"
            >
              {compact ? (
                <ChevronsRight size={16} />
              ) : (
                <ChevronsLeft size={16} />
              )}
            </PressScale>
          </div>

          {/* WORKSPACE */}
          {activeWorkspace && !compact && (
            <div className="px-4 pb-4">
              <button
                onClick={() =>
                  switchWorkspace(Number(activeWorkspace.id)).catch(() => {})
                }
                className="w-full text-left rounded-md bg-white/[0.03] px-3 py-2 hover:bg-white/[0.05]"
              >
                <div className="text-sm font-medium">
                  {activeWorkspace.name}
                </div>
                <div className="text-[11px] uppercase text-white/40">
                  {activeWorkspace.role}
                </div>
              </button>
            </div>
          )}

          {/* NAV */}
          <nav className="flex-1 overflow-y-auto px-2 space-y-4">
            {navGroups.map((group) => (
              <div key={group.key}>
                {!compact && (
                  <div className="px-2 pb-1 text-[11px] uppercase tracking-[0.22em] text-white/35">
                    {group.label}
                  </div>
                )}

                <div className="space-y-1">
                  {group.items.map((item) => {
                    const active = isHrefActive(pathname, item.href);
                    const Icon = item.icon;

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={cx(
                          "group relative flex items-center gap-3 px-3 py-2 text-[14px] text-white/65 transition",
                          "hover:bg-white/[0.04] hover:text-white",
                          active && "text-white font-medium",
                        )}
                      >
                        <span
                          className={cx(
                            "absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-full bg-white/0 transition",
                            active && "bg-white",
                          )}
                        />

                        <Icon className="h-4 w-4 shrink-0" />

                        {!compact && <span>{item.label}</span>}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          {/* FOOTER */}
          {!compact && (
            <div className="px-4 py-4 border-t border-white/6 text-xs text-white/40">
              Signed in as {userName}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
