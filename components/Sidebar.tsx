"use client";

import { useEffect, useMemo, useState, type ComponentType } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  BriefcaseBusiness,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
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

function buildNavGroups(dashboardHref: string, isPlatformAdmin = false): GroupItem[] {
  return [
    {
      key: "dashboard",
      label: "Dashboard",
      icon: Home,
      items: [{ href: dashboardHref, label: "Overview", icon: LayoutDashboard }],
    },
    {
      key: "campaigns",
      label: "Campaigns",
      icon: KanbanSquare,
      items: [
        { href: "/campaigns", label: "Builder", icon: Sparkles },
        { href: "/campaigns/list", label: "Campaign List", icon: FileText },
      ],
    },
    {
      key: "leads",
      label: "Leads",
      icon: Users,
      items: [
        { href: "/leads", label: "Lead Manager", icon: Users },
        { href: "/import", label: "CSV Import", icon: Upload },
      ],
    },
    {
      key: "insights",
      label: "Insights",
      icon: BarChart3,
      items: [
        { href: "/analytics", label: "Analytics", icon: BarChart3 },
        { href: "/activity", label: "Activity", icon: Activity },
      ],
    },
    {
      key: "tools",
      label: "Tools",
      icon: BriefcaseBusiness,
      items: [
        { href: "/settings", label: "Settings", icon: Settings2 },
        ...(isPlatformAdmin
          ? [
              { href: "/admin/overview", label: "Admin Overview", icon: ShieldCheck },
              { href: "/admin/users", label: "Admin Users", icon: Users },
              { href: "/admin/activity", label: "Admin Activity", icon: ShieldCheck },
            ]
          : []),
        { href: "/integrations", label: "Integrations", icon: BriefcaseBusiness },
        { href: "/diagnostics/webhooks", label: "Webhook Diagnostics", icon: Webhook },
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

function UserAvatar({
  name,
  imageUrl,
  compact,
}: {
  name: string;
  imageUrl?: string | null;
  compact: boolean;
}) {
  const initials = getInitials(name);

  return (
    <div
      className={[
        "shrink-0 overflow-hidden bg-gradient-to-br from-white to-slate-300 text-slate-900 font-black",
        compact ? "h-11 w-11 rounded-2xl" : "h-12 w-12 rounded-2xl",
        "flex items-center justify-center",
      ].join(" ")}
    >
      {imageUrl ? (
        <img src={imageUrl} alt="User avatar" className="h-full w-full object-cover" />
      ) : (
        <span>{initials}</span>
      )}
    </div>
  );
}

function findGroupKey(pathname: string, navGroups: GroupItem[]) {
  const group = navGroups.find((g) =>
    g.items.some((item) => pathname === item.href || pathname.startsWith(item.href)),
  );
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
        className={`fixed inset-0 z-40 bg-slate-950/50 transition lg:hidden ${mobileOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"}`}
      />

      <aside
        data-sidebar
        className={[
          "fixed inset-y-0 left-0 z-50 w-[320px] max-w-[calc(100vw-1rem)] -translate-x-full transition-transform duration-300 lg:static lg:z-auto lg:max-w-none lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "",
          compact ? "lg:w-[92px]" : "lg:w-[300px]",
        ].join(" ")}
      >
        <div className="flex h-full flex-col overflow-y-auto border-r border-white/12 bg-[#050915]/96 text-white shadow-2xl lg:sticky lg:top-0 lg:h-screen lg:shadow-none">
          <div className="px-4 py-4">
            <div className="flex items-start justify-between gap-3">
              <Link href="/" className="flex items-center gap-3 text-left" onClick={closeMobileIfNeeded}>
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-cyan-500 shadow-lg shadow-emerald-500/20">
                  <Sparkles className="h-5 w-5 text-white" />
                </div>

                {!compact && (
                  <div>
                    <h1 className="text-lg font-black tracking-tight">Damolix</h1>
                    <p className="text-xs text-white/75">Revenue workflow control</p>
                  </div>
                )}
              </Link>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={closeMobileIfNeeded}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white/90 transition hover:bg-white/16 hover:text-white lg:hidden"
                  aria-label="Close sidebar"
                >
                  <X className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setCollapsed((value) => !value)}
                  className="hidden h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white/90 transition hover:bg-white/16 hover:text-white lg:inline-flex"
                  aria-label={compact ? "Expand sidebar" : "Collapse sidebar"}
                  title={compact ? "Expand sidebar" : "Collapse sidebar"}
                >
                  {compact ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="mt-5 rounded-3xl border border-white/12 bg-white/8 p-4">
              <div className={["flex", compact ? "justify-center" : "items-center gap-3"].join(" ")}>
                <UserAvatar name={userName} imageUrl={userImage} compact={compact} />

                {!compact && (
                  <div className="min-w-0 flex-1">
                    <p className="text-xs uppercase tracking-[0.18em] text-emerald-300/90">{greeting}</p>
                    <p className="truncate text-sm font-semibold">Welcome back, {userName}</p>
                    {workspaces.length ? (
                      <select
                        className="mt-3 w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-medium text-white"
                        value={currentWorkspaceId || ""}
                        onChange={(event) => switchWorkspace(Number(event.target.value)).catch(() => {})}
                      >
                        {workspaces.map((workspace) => (
                          <option key={workspace.id} value={workspace.id} className="text-slate-900">
                            {workspace.name} • {workspace.role}
                          </option>
                        ))}
                      </select>
                    ) : null}
                  </div>
                )}
              </div>
            </div>
          </div>

          <nav className="space-y-2 px-3 pb-4">
            {navGroups.map((group) => {
              const Icon = group.icon;
              const groupActive = group.items.some((item) => isActiveHref(item.href));
              const isOpen = openGroup === group.key;

              return (
                <div
                  key={group.key}
                  className={["rounded-2xl", groupActive ? "border border-white/12 bg-white/8" : ""].join(" ")}
                >
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.key, group.items[0].href)}
                    className="flex w-full items-center justify-between rounded-2xl px-3 py-3 transition hover:bg-white/10"
                    title={group.label}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={[
                          "flex h-10 w-10 items-center justify-center rounded-xl transition",
                          groupActive ? "bg-cyan-500/18 text-white" : "bg-white/10 text-white/90",
                        ].join(" ")}
                      >
                        <Icon className="h-5 w-5" />
                      </span>

                      {!compact && (
                        <div>
                          <p className="text-sm font-semibold">{group.label}</p>
                          <p className="text-[11px] text-white/60">Open section</p>
                        </div>
                      )}
                    </div>

                    {!compact && (
                      <ChevronDown className={["h-4 w-4 transition-transform", isOpen ? "rotate-180" : ""].join(" ")} />
                    )}
                  </button>

                  {!compact && isOpen && (
                    <div className="space-y-1 px-3 pb-3">
                      {group.items.map((item) => {
                        const ItemIcon = item.icon;
                        const active = isActiveHref(item.href);

                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={closeMobileIfNeeded}
                            className={[
                              "flex items-center gap-3 rounded-xl px-3 py-3 transition",
                              active ? "bg-cyan-500/18 ring-1 ring-cyan-300/30" : "hover:bg-white/14",
                            ].join(" ")}
                            title={item.label}
                          >
                            <span
                              className={[
                                "flex h-9 w-9 items-center justify-center rounded-lg transition",
                                active ? "bg-cyan-400/24" : "bg-white/12",
                              ].join(" ")}
                            >
                              <ItemIcon className="h-4 w-4" />
                            </span>

                            <div>
                              <p className="text-sm font-medium">{item.label}</p>
                              <p className="text-[11px] text-white/60">Open section</p>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          <div className="mt-auto px-4 pb-5">
            {!compact ? (
              <div className="rounded-3xl border border-white/12 bg-white/8 p-4">
                <div className="flex items-center gap-3">
                  <CircleUserRound className="h-10 w-10 text-cyan-300" />
                  <div>
                    <p className="text-sm font-semibold">Damolix workspace</p>
                    <p className="text-xs text-white/75">Responsive navigation • live routes • synced state</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex justify-center">
                <CircleUserRound className="h-6 w-6 text-white/70" />
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
