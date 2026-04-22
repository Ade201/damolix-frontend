"use client";

import { useEffect, useState } from "react";
import { RefreshCcw, Search } from "lucide-react";
import AppShell from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import { EmptyState, PageSkeleton } from "@/components/ui/Feedback";
import { MetricTile, SurfaceCard, TableShell, ToolbarButton } from "@/components/ui/DamolixPrimitives";
import { fetchJson } from "@/lib/api";

type AdminUsersPayload = {
  role: string;
  query: string;
  summary: {
    total: number;
    active_recently: number;
  };
  items: Array<{
    id: number;
    name: string;
    email: string | null;
    phone: string | null;
    phone_country_code: string | null;
    country: string | null;
    billing_country: string | null;
    currency_preference: string | null;
    account_type: string | null;
    platform_role: string;
    auth_provider: string;
    email_verified: boolean;
    phone_verified: boolean;
    onboarding_completed: boolean;
    active_workspace_name: string | null;
    plan_code: string | null;
    subscription_status: string | null;
    role: string | null;
    created_at: string;
    last_login_at: string | null;
    successful_login_count: number;
    active_recently: boolean;
  }>;
};

export default function AdminUsersPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<AdminUsersPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  async function load(mode: "initial" | "refresh" = "initial") {
    if (mode === "initial") setLoading(true);
    else setRefreshing(true);
    try {
      const payload = await fetchJson<AdminUsersPayload>(`/admin/users?query=${encodeURIComponent(query)}`);
      setData(payload);
      setError(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Admin users failed to load.";
      setError(message);
      showToast({ tone: "error", title: "Admin users failed", description: message });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    load("initial");
  }, [query]);

  return (
    <AppShell
      title="User Directory"
      subtitle="A polished operator view of signup, onboarding, verification, country, billing currency, workspace, plan, and activity data."
      actions={(
        <ToolbarButton type="button" onClick={() => load("refresh")} disabled={refreshing} icon={RefreshCcw}>
          {refreshing ? "Refreshing…" : "Refresh"}
        </ToolbarButton>
      )}
    >
      {error ? <div className="rounded-[1.5rem] border border-rose-200 bg-rose-50/90 p-4 text-rose-700">{error}</div> : null}

      <SurfaceCard tone="spotlight">
        <label className="grid gap-2">
          <span className="text-sm font-semibold text-slate-700">Search users</span>
          <div className="flex items-center gap-3 rounded-[1.3rem] border border-slate-200 bg-white/90 px-4 py-3">
            <Search className="h-4 w-4 text-slate-500" />
            <input
              className="w-full border-0 bg-transparent p-0 text-slate-900 outline-none"
              placeholder="Name, email, phone, country, plan, or auth provider"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
        </label>
      </SurfaceCard>

      {loading && !data ? (
        <PageSkeleton cards={5} />
      ) : data ? (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <MetricTile label="Visible users" value={data.summary.total} accent="slate" />
            <MetricTile label="Recently active" value={data.summary.active_recently} accent="mint" />
          </div>

          <TableShell
            title="Admin user registry"
            description="Every visible user-facing profile state the platform admin needs: contact details, billing, verification, onboarding, plan, and login recency."
          >
            {data.items.length ? (
              <div className="overflow-x-auto">
                <table className="min-w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200/80">
                      <th className="px-4 py-3">User</th>
                      <th className="px-4 py-3">Contact</th>
                      <th className="px-4 py-3">Country</th>
                      <th className="px-4 py-3">Billing</th>
                      <th className="px-4 py-3">Account</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3">Plan</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Last login</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((item) => (
                      <tr key={item.id} className="border-b border-slate-100/80 align-top">
                        <td className="px-4 py-4">
                          <p className="font-semibold text-slate-950">{item.name}</p>
                          <p className="text-slate-600">{item.email || "No email"}</p>
                          <p className="text-xs text-slate-500">Joined {new Date(item.created_at).toLocaleDateString()}</p>
                        </td>
                        <td className="px-4 py-4">
                          <p className="text-slate-950">{item.phone || "No phone"}</p>
                          <p className="text-xs text-slate-500">{item.phone_country_code || "No dial code"}</p>
                        </td>
                        <td className="px-4 py-4">{item.country || "Not set"}</td>
                        <td className="px-4 py-4">{item.billing_country || "Not set"} / {item.currency_preference || "N/A"}</td>
                        <td className="px-4 py-4">
                          <p className="capitalize text-slate-950">{item.account_type || "Not set"}</p>
                          <p className="text-xs capitalize text-slate-500">{item.auth_provider}</p>
                        </td>
                        <td className="px-4 py-4">
                          <p className="text-slate-950">{item.platform_role}</p>
                          <p className="text-xs text-slate-500">{item.role || "No workspace role"}</p>
                        </td>
                        <td className="px-4 py-4">
                          <p className="text-slate-950">{item.plan_code || "No plan"}</p>
                          <p className="text-xs text-slate-500">{item.subscription_status || "No subscription"}</p>
                          <p className="text-xs text-slate-500">{item.active_workspace_name || "No workspace"}</p>
                        </td>
                        <td className="px-4 py-4">
                          <p className="text-slate-950">{item.email_verified ? "Email verified" : "Email pending"}</p>
                          <p className="text-xs text-slate-500">{item.phone_verified ? "Phone verified" : "Phone pending"}</p>
                          <p className="text-xs text-slate-500">{item.onboarding_completed ? "Onboarded" : "Onboarding pending"}</p>
                        </td>
                        <td className="px-4 py-4">
                          <p className="text-slate-950">{item.last_login_at ? new Date(item.last_login_at).toLocaleString() : "No successful login"}</p>
                          <p className="text-xs text-slate-500">{item.successful_login_count} successful logins</p>
                          <p className={`text-xs font-semibold ${item.active_recently ? "text-emerald-700" : "text-slate-500"}`}>
                            {item.active_recently ? "Active in 30d" : "Inactive in 30d"}
                          </p>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState title="No users matched" description="Try a different query or create more users through signup and onboarding." />
            )}
          </TableShell>
        </div>
      ) : null}
    </AppShell>
  );
}
