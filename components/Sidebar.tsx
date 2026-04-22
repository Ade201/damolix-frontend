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
      className={[
        "shrink-0 overflow-hidden rounded-[22px] bg-white text-slate-900 font-black shadow-sm",
        compact ? "h-12 w-12" : "h-14 w-14",
        "flex items-center justify-center",
      ].join(" ")}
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
        className={`fixed inset-0 z-40 bg-slate-950/45 transition lg:hidden ${mobileOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"}`}
      />

      <aside
        data-sidebar
        className={[
          "fixed inset-y-0 left-0 z-50 w-[336px] max-w-[calc(100vw-1rem)] -translate-x-full transition-transform duration-300 lg:static lg:z-auto lg:max-w-none lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "",
          compact ? "lg:w-[104px]" : "lg:w-[318px]",
        ].join(" ")}
      >
        <div className="flex h-full flex-col overflow-y-auto border-r border-slate-800 bg-[#0f172a] text-white shadow-[0_28px_80px_rgba(2,8,23,0.34)] lg:sticky lg:top-0 lg:h-screen lg:shadow-none">
          <div className="px-4 py-4">
            <div className="flex items-start justify-between gap-3">
              <Link href="/" className="flex items-center gap-3 text-left" onClick={closeMobileIfNeeded}>
                {/* DAMOLIX LOGO SLOT */}
                {/* RECOMMENDED SIZE: 128x128px square sidebar brand mark */}
                {/* MOBILE LOGO VARIANT: use a simplified 96x96px mark for compact/mobile sidebar states */}
                {/* REPLACE WITH FINAL BRAND ASSET */}
                <div className="flex h-12 w-12 items-center justify-center rounded-[22px] bg-white text-slate-950 shadow-sm">
                  <Sparkles className="h-5 w-5" />
                </div>
                {!compact ? (
                  <div>
                    <p className="text-base font-black tracking-tight text-white">Damolix</p>
                    <p className="text-[11px] uppercase tracking-[0.24em] text-white/60">Revenue operating system</p>
                  </div>
                ) : null}
              </Link>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCollapsed((value) => !value)}
                  className="hidden h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-white/75 lg:inline-flex"
                  aria-label={compact ? "Expand sidebar" : "Collapse sidebar"}
                >
                  {compact ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={closeMobileIfNeeded}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-white/75 lg:hidden"
                  aria-label="Close navigation"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className={`mt-4 rounded-[28px] border border-white/10 bg-white/[0.04] p-4 ${compact ? "px-3" : ""}`}>
              <div className={`flex ${compact ? "justify-center" : "items-start gap-3"}`}>
                <UserAvatar name={userName} imageUrl={userImage} compact={compact} />
                {!compact ? (
                  <div className="min-w-0">
                    <p className="text-sm text-white/70">{greeting}</p>
                    <p className="truncate text-lg font-bold text-white">{userName}</p>
                    <div className="mt-2 inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/70">
                      <CircleUserRound className="h-3.5 w-3.5" />
                      {isPlatformAdmin ? "Platform admin" : "Workspace operator"}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          <div className="px-3 pb-5">
            {!compact ? (
              <div className="mb-4 rounded-[26px] border border-white/10 bg-white/[0.04] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/60">Active workspace</p>
                <div className="mt-3 space-y-2">
                  {workspaces.slice(0, 4).map((workspace) => {
                    const active = Number(workspace.id) === Number(currentWorkspaceId);
                    return (
                      <button
                        key={workspace.id}
                        type="button"
                        onClick={() => switchWorkspace(Number(workspace.id)).catch(() => {})}
                        className={`flex w-full items-center justify-between rounded-2xl px-3 py-3 text-left text-sm transition ${
                          active ? "bg-white text-slate-950 shadow-sm" : "bg-white/[0.04] text-white/80 hover:bg-white/[0.08]"
                        }`}
                      >
                        <span className="truncate font-semibold">{workspace.name}</span>
                        <span className={`rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-[0.16em] ${active ? "bg-slate-100 text-slate-700" : "bg-white/[0.06] text-white/60"}`}>
                          {workspace.plan_code || workspace.role}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            <nav className="space-y-3">
              {navGroups.map((group) => {
                const expanded = openGroup === group.key;
                const GroupIcon = group.icon;
                const firstHref = group.items[0]?.href || dashboardHref;
                return (
                  <div key={group.key} className="rounded-[24px] border border-white/8 bg-white/[0.03] p-2">
                    <button
                      type="button"
                      onClick={() => toggleGroup(group.key, firstHref)}
                      className={`flex w-full items-center justify-between rounded-[20px] px-3 py-3 text-left ${expanded ? "bg-white/[0.08]" : "hover:bg-white/[0.05]"}`}
                    >
                      <div className={`flex items-center gap-3 ${compact ? "justify-center" : ""}`}>
                        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/[0.06] text-white">
                          <GroupIcon className="h-4 w-4" />
                        </div>
                        {!compact ? <span className="text-sm font-semibold text-white">{group.label}</span> : null}
                      </div>
                      {!compact ? <ChevronDown className={`h-4 w-4 text-white/60 transition ${expanded ? "rotate-180" : ""}`} /> : null}
                    </button>

                    {(expanded || compact) && (
                      <div className={`mt-2 space-y-1 ${compact ? "" : "pl-1"}`}>
                        {group.items.map((item) => {
                          const active = isActiveHref(item.href);
                          const ItemIcon = item.icon;
                          return (
                            <Link
                              key={item.href}
                              href={item.href}
                              onClick={closeMobileIfNeeded}
                              className={`flex items-center gap-3 rounded-[18px] px-3 py-3 text-sm transition ${
                                active
                                  ? "bg-white text-slate-950 shadow-sm"
                                  : "text-white/72 hover:bg-white/[0.05] hover:text-white"
                              } ${compact ? "justify-center" : ""}`}
                            >
                              <ItemIcon className="h-4 w-4 shrink-0" />
                              {!compact ? <span className="font-semibold">{item.label}</span> : null}
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>
          </div>
        </div>
      </aside>
    </>
  );
}
