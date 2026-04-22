"use client";

import { useEffect, useState } from "react";
import { RefreshCcw, Search } from "lucide-react";
import AppShell from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import { EmptyState, PageSkeleton } from "@/components/ui/Feedback";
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
      title="Admin Users"
      subtitle="Visible user registry for signup and onboarding details, phone and email data, country, billing country, selected currency, plan, and recent activity."
      actions={(
        <button
          type="button"
          onClick={() => load("refresh")}
          disabled={refreshing}
          className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
        >
          <RefreshCcw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          {refreshing ? "Refreshing…" : "Refresh"}
        </button>
      )}
    >
      {error ? <div className="mb-6 rounded-3xl border border-rose-200 bg-rose-50 p-4 text-rose-700">{error}</div> : null}

      <div className="mb-6 rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm">
        <label className="grid gap-2">
          <span className="text-sm font-semibold text-slate-700">Search users</span>
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3">
            <Search className="h-4 w-4 text-slate-500" />
            <input className="w-full border-0 bg-transparent p-0 text-slate-900 outline-none" placeholder="Name, email, phone, country, plan, or auth provider" value={query} onChange={(event) => setQuery(event.target.value)} />
          </div>
        </label>
      </div>

      {loading && !data ? (
        <PageSkeleton cards={5} />
      ) : data ? (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-500">Visible Users</p>
              <p className="mt-3 text-3xl font-black text-slate-950">{data.summary.total}</p>
            </div>
            <div className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-500">Recently Active</p>
              <p className="mt-3 text-3xl font-black text-slate-950">{data.summary.active_recently}</p>
            </div>
          </div>

          <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            {data.items.length ? (
              <div className="overflow-x-auto">
                <table className="min-w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200">
                      <th className="px-3 py-3">User</th>
                      <th className="px-3 py-3">Contact</th>
                      <th className="px-3 py-3">Country</th>
                      <th className="px-3 py-3">Billing</th>
                      <th className="px-3 py-3">Account</th>
                      <th className="px-3 py-3">Platform Role</th>
                      <th className="px-3 py-3">Plan</th>
                      <th className="px-3 py-3">Status</th>
                      <th className="px-3 py-3">Last Login</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((item) => (
                      <tr key={item.id} className="border-b border-slate-100 align-top">
                        <td className="px-3 py-3">
                          <p className="font-semibold text-slate-900">{item.name}</p>
                          <p className="text-slate-600">{item.email || "No email"}</p>
                          <p className="text-xs text-slate-500">Joined {new Date(item.created_at).toLocaleDateString()}</p>
                        </td>
                        <td className="px-3 py-3">
                          <p className="text-slate-900">{item.phone || "No phone"}</p>
                          <p className="text-xs text-slate-500">{item.phone_country_code || "No dial code"}</p>
                        </td>
                        <td className="px-3 py-3">{item.country || "Not set"}</td>
                        <td className="px-3 py-3">{item.billing_country || "Not set"} / {item.currency_preference || "N/A"}</td>
                        <td className="px-3 py-3">
                          <p className="capitalize text-slate-900">{item.account_type || "Not set"}</p>
                          <p className="text-xs text-slate-500 capitalize">{item.auth_provider}</p>
                          <p className="text-xs text-slate-500">{item.role || "No workspace role"}</p>
                        </td>
                        <td className="px-3 py-3">
                          <p className="text-slate-900">{item.platform_role}</p>
                        </td>
                        <td className="px-3 py-3">
                          <p className="text-slate-900">{item.plan_code || "No plan"}</p>
                          <p className="text-xs text-slate-500">{item.subscription_status || "No subscription"}</p>
                          <p className="text-xs text-slate-500">{item.active_workspace_name || "No workspace"}</p>
                        </td>
                        <td className="px-3 py-3">
                          <p className="text-slate-900">{item.email_verified ? "Email verified" : "Email pending"}</p>
                          <p className="text-xs text-slate-500">{item.phone_verified ? "Phone verified" : "Phone pending"}</p>
                          <p className="text-xs text-slate-500">{item.onboarding_completed ? "Onboarded" : "Onboarding pending"}</p>
                        </td>
                        <td className="px-3 py-3">
                          <p className="text-slate-900">{item.last_login_at ? new Date(item.last_login_at).toLocaleString() : "No successful login"}</p>
                          <p className="text-xs text-slate-500">{item.successful_login_count} successful logins</p>
                          <p className={`text-xs font-semibold ${item.active_recently ? "text-emerald-700" : "text-slate-500"}`}>{item.active_recently ? "Active in 30d" : "Inactive in 30d"}</p>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState title="No users matched" description="Try a different query or create more users through signup and onboarding." />
            )}
          </section>
        </div>
      ) : null}
    </AppShell>
  );
}
