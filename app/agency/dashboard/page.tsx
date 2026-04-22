"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { fetchJson } from "@/lib/api";
import type { WorkspaceContext } from "@/lib/auth";

type Campaign = {
  id: number;
  name: string;
  leads_count: number;
  status: string;
};

export default function AgencyDashboardPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [workspace, setWorkspace] = useState<WorkspaceContext | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetchJson<{ campaigns: Campaign[] }>("/campaigns/list").then((payload) => setCampaigns(payload.campaigns)),
      fetchJson<WorkspaceContext>("/workspaces/current").then(setWorkspace),
    ])
      .catch((err) => setError(err.message));
  }, []);

  return (
    <AppShell
      title="Agency Dashboard"
      subtitle="Agency and team accounts land here after onboarding so workspace-level operations start in the correct context."
    >
      {error ? <div className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-rose-700">{error}</div> : null}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Active campaigns</p>
          <p className="mt-3 text-4xl font-black text-slate-900">{campaigns.filter((item) => item.status === "active").length}</p>
        </div>
        <div className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Client workspaces</p>
          <p className="mt-3 text-4xl font-black text-slate-900">{workspace?.clients?.length || 0}</p>
        </div>
        <div className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Attached leads</p>
          <p className="mt-3 text-4xl font-black text-slate-900">{campaigns.reduce((sum, item) => sum + item.leads_count, 0)}</p>
        </div>
      </div>
    </AppShell>
  );
}
