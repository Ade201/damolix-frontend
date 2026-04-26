"use client";

import { useEffect, useMemo, useState, type ComponentType } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  BriefcaseBusiness,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  CircleUserRound,
  FileText,
  Home,
  KanbanSquare,
  LayoutDashboard,
  Settings2,
  ShieldCheck,
  Sparkles,
  Upload,
  Users,
  Webhook,
  X,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import HoverLift from "@/components/ui/HoverLift";
import Inline from "@/components/ui/Inline";
import PressScale from "@/components/ui/PressScale";
import Stack from "@/components/ui/Stack";
import { cx } from "@/components/ui/cx";
import { fetchJson } from "@/lib/api";
import { getStoredSession, persistSession, type WorkspaceContext, type WorkspaceSummary } from "@/lib/auth";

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
  icon: ComponentType<{ className?: string }>;
  items: NavItem[];
};

const STORAGE_KEY = "outreach-sidebar-collapsed";

export function buildNavGroups(dashboardHref: string, isPlatformAdmin = false): GroupItem[] {
  return [
    {
      key: "dashboard",
      label: "Overview",
      icon: Home,
      items: [{ href: dashboardHref, label: "Executive Dashboard", icon: LayoutDashboard }],
    },
    {
      key: "campaigns",
      label: "Pipeline",
      icon: KanbanSquare,
      items: [
        { href: "/campaigns", label: "Campaign Studio", icon: Sparkles },
        { href: "/campaigns/list", label: "Campaign Registry", icon: FileText },
      ],
    },
    {
      key: "leads",
      label: "Data",
      icon: Users,
      items: [
        { href: "/leads", label: "Lead Intelligence", icon: Users },
        { href: "/import", label: "Import Center", icon: Upload },
      ],
    },
    {
      key: "insights",
      label: "Insight",
      icon: BarChart3,
      items: [
        { href: "/analytics", label: "Analytics", icon: BarChart3 },
        { href: "/activity", label: "Activity Stream", icon: Activity },
      ],
    },
    {
      key: "tools",
      label: "Operations",
      icon: BriefcaseBusiness,
      items: [
        { href: "/integrations", label: "Integrations", icon: BriefcaseBusiness },
        { href: "/diagnostics/webhooks", label: "Webhook Diagnostics", icon: Webhook },
        { href: "/settings", label: "Profile & Settings", icon: Settings2 },
        ...(isPlatformAdmin
          ? [
              { href: "/admin/overview", label: "Admin Overview", icon: ShieldCheck },
              { href: "/admin/users", label: "User Directory", icon: Users },
              { href: "/admin/activity", label: "Admin Activity", icon: ShieldCheck },
            ]
          : []),
      ],
    },
  ];
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "DM";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

function UserAvatar({ name, imageUrl, compact }: { name: string; imageUrl?: string | null; compact: boolean }) {
  const initials = getInitials(name);
  return (
    <div
      className={cx(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-[18px] bg-white/90 font-bold text-slate-950 shadow-[0_10px_30px_rgba(15,23,42,0.2)]",
        compact ? "h-12 w-12 text-sm" : "h-14 w-14 text-base",
      )}
    >
      {imageUrl ? <img src={imageUrl} alt="User avatar" className="h-full w-full object-cover" /> : <span>{initials}</span>}
    </div>
  );
}

function findGroupKey(pathname: string, navGroups: GroupItem[]) {
  const group = navGroups.find((g) => g.items.some((item) => pathname === item.href || pathname.startsWith(item.href)));
  return group?.key ?? "dashboard";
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
  const navGroups = useMemo(() => buildNavGroups(dashboardHref, isPlatformAdmin), [dashboardHref, isPlatformAdmin]);
  const [collapsed, setCollapsed] = useState(false);
  const [openGroup, setOpenGroup] = useState<string>("dashboard");

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored !== null) setCollapsed(stored === "1");
  }, []);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, collapsed ? "1" : "0");
  }, [collapsed]);

  useEffect(() => {
    setOpenGroup(findGroupKey(pathname, navGroups));
  }, [navGroups, pathname]);

  const compact = collapsed && !mobileOpen;
  const greeting = useMemo(() => getGreeting(), []);
  const activeWorkspace = workspaces.find((workspace) => Number(workspace.id) === Number(currentWorkspaceId)) || workspaces.find((workspace) => workspace.is_active) || null;

  function closeMobileIfNeeded() {
    onCloseMobile?.();
  }

  function toggleGroup(key: string, firstHref: string) {
    if (compact) {
      router.push(firstHref);
      return;
    }
    setOpenGroup((prev) => (prev === key ? "" : key));
  }

  function isActiveHref(href: string) {
    return pathname === href || pathname.startsWith(href);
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
          active_workspace_id: payload.currentWorkspace?.workspace?.id || workspaceId,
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
      <button
        type="button"
        onClick={closeMobileIfNeeded}
        aria-label="Close navigation"
        className={cx("fixed inset-0 z-40 bg-slate-950/55 backdrop-blur-sm transition lg:hidden", mobileOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0")}
      />

      <aside
        data-sidebar
        className={cx(
          "fixed inset-y-0 left-0 z-50 max-w-[calc(100vw-16px)] -translate-x-full px-3 py-3 transition-transform duration-300 lg:static lg:z-auto lg:max-w-none lg:translate-x-0 lg:p-4",
          mobileOpen && "translate-x-0",
          compact ? "w-[112px]" : "w-[328px]",
        )}
      >
        <div className="flex h-full flex-col overflow-hidden rounded-[32px] border border-white/10 bg-[linear-gradient(180deg,rgba(9,14,27,0.98),rgba(12,20,38,0.94))] text-white shadow-[0_36px_110px_rgba(2,8,23,0.4)] lg:sticky lg:top-4 lg:h-[calc(100vh-32px)] lg:shadow-[0_30px_90px_rgba(2,8,23,0.28)]">
          <div className="border-b border-white/8 px-4 pb-4 pt-4">
            <Inline align="flex-start" justify="space-between" gap={12} wrap={false}>
              <Link href="/" className={cx("min-w-0 text-left", compact ? "flex justify-center" : "flex items-center gap-3")} onClick={closeMobileIfNeeded}>
                <BrandLogo
                  src="/assets/logo/damolix-logo-128.png"
                  size={128}
                  priority
                  imageClassName={compact ? "h-11 w-11" : "h-12 w-12"}
                />
                {!compact ? (
                  <div className="min-w-0">
                    <p className="truncate text-base font-bold tracking-tight text-white">Damolix</p>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-white/45">Workspace command</p>
                  </div>
                ) : null}
              </Link>

              <Inline gap={8} wrap={false}>
                <PressScale
                  type="button"
                  onClick={() => setCollapsed((value) => !value)}
                  className="hidden h-10 w-10 items-center justify-center rounded-[18px] border border-white/10 bg-white/[0.05] text-white/70 lg:inline-flex"
                  aria-label={compact ? "Expand sidebar" : "Collapse sidebar"}
                >
                  {compact ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
                </PressScale>
                <PressScale
                  type="button"
                  onClick={closeMobileIfNeeded}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-[18px] border border-white/10 bg-white/[0.05] text-white/70 lg:hidden"
                  aria-label="Close navigation"
                >
                  <X className="h-4 w-4" />
                </PressScale>
              </Inline>
            </Inline>

            <div className={cx("mt-4 rounded-[26px] border border-white/8 bg-white/[0.04] p-4", compact && "px-2 py-3")}>
              <div className={cx("flex", compact ? "justify-center" : "items-start gap-3")}>
                <UserAvatar name={userName} imageUrl={userImage} compact={compact} />
                {!compact ? (
                  <div className="min-w-0">
                    <p className="text-sm text-white/55">{greeting}</p>
                    <p className="truncate text-lg font-semibold text-white">{userName}</p>
                    <div className="mt-2 inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/62">
                      <CircleUserRound className="h-3.5 w-3.5" />
                      {isPlatformAdmin ? "Platform admin" : "Workspace operator"}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
            <Stack gap={16}>
              {activeWorkspace ? (
                <div className={cx("rounded-[26px] border border-white/8 bg-white/[0.04] p-4", compact && "px-3")}>
                  {!compact ? (
                    <Stack gap={12}>
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.2em] text-white/45">Active workspace</p>
                        <p className="mt-2 truncate text-base font-semibold text-white">{activeWorkspace.name}</p>
                        <p className="mt-1 text-sm text-white/55">{activeWorkspace.plan_code || activeWorkspace.role}</p>
                      </div>
                      <div className="grid gap-2">
                        {workspaces.slice(0, 5).map((workspace) => {
                          const active = Number(workspace.id) === Number(currentWorkspaceId);
                          return (
                            <PressScale
                              key={workspace.id}
                              type="button"
                              onClick={() => switchWorkspace(Number(workspace.id)).catch(() => {})}
                              className={cx(
                                "flex w-full items-center justify-between rounded-[18px] px-3 py-3 text-left text-sm",
                                active ? "bg-white text-slate-950 shadow-sm" : "bg-white/[0.05] text-white/72",
                              )}
                            >
                              <span className="truncate font-medium">{workspace.name}</span>
                              <span className={cx("rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-[0.14em]", active ? "bg-slate-100 text-slate-700" : "bg-white/[0.08] text-white/55")}>
                                {workspace.role}
                              </span>
                            </PressScale>
                          );
                        })}
                      </div>
                    </Stack>
                  ) : (
                    <div className="flex justify-center">
                      <div className="flex h-12 w-12 items-center justify-center rounded-[18px] bg-white text-sm font-bold text-slate-950 shadow-sm">
                        {getInitials(activeWorkspace.name)}
                      </div>
                    </div>
                  )}
                </div>
              ) : null}

              <nav className="space-y-3">
                {navGroups.map((group) => {
                  const expanded = openGroup === group.key;
                  const GroupIcon = group.icon;
                  const firstHref = group.items[0]?.href || dashboardHref;
                  const groupActive = group.items.some((item) => isActiveHref(item.href));

                  return (
                    <div key={group.key} className="rounded-[24px] border border-white/8 bg-white/[0.03] p-2">
                      <PressScale
                        type="button"
                        onClick={() => toggleGroup(group.key, firstHref)}
                        className={cx(
                          "flex w-full items-center justify-between rounded-[20px] px-3 py-3 text-left",
                          groupActive ? "bg-white/[0.08] text-white" : "text-white/78",
                        )}
                      >
                        <div className={cx("flex min-w-0 items-center gap-3", compact && "justify-center")}>
                          <div className={cx("flex h-10 w-10 shrink-0 items-center justify-center rounded-[16px]", groupActive ? "bg-white text-slate-950" : "bg-white/[0.06] text-white")}>
                            <GroupIcon className="h-4 w-4" />
                          </div>
                          {!compact ? (
                            <div className="min-w-0">
                              <span className="block truncate text-sm font-semibold text-white">{group.label}</span>
                              <span className="block truncate text-[12px] text-white/45">{group.items.length} destinations</span>
                            </div>
                          ) : null}
                        </div>
                        {!compact ? <ChevronDown className={cx("h-4 w-4 text-white/45 transition", expanded && "rotate-180")} /> : null}
                      </PressScale>

                      {(expanded || compact) && (
                        <div className={cx("mt-2 space-y-1", compact ? "" : "pl-1")}>
                          {group.items.map((item) => {
                            const active = isActiveHref(item.href);
                            const ItemIcon = item.icon;

                            return (
                              <HoverLift key={item.href}>
                                <Link
                                  href={item.href}
                                  onClick={closeMobileIfNeeded}
                                  className={cx(
                                    "flex items-center gap-3 rounded-[18px] px-3 py-3 text-sm",
                                    active ? "bg-white text-slate-950 shadow-sm" : "text-white/64 hover:bg-white/[0.05] hover:text-white",
                                    compact && "justify-center",
                                  )}
                                  title={compact ? item.label : undefined}
                                >
                                  <ItemIcon className="h-4 w-4 shrink-0" />
                                  {!compact ? <span className="font-medium">{item.label}</span> : null}
                                </Link>
                              </HoverLift>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </nav>
            </Stack>
          </div>
        </div>
      </aside>
    </>
  );
}
