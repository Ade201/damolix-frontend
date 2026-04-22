"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import { fetchJson } from "@/lib/api";
import { getActionLabel, getPlatformMeta } from "@/lib/platforms";

type Activity = { id: number; action_type: string; note: string | null; executed_at: string; campaign_name: string | null; platform?: string | null };

export default function ActivityPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<Activity[]>([]);
  const [summary, setSummary] = useState<{ todayCount: number; failedCount: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetchJson<{ activities: Activity[]; success: boolean }>("/activity/list"),
      fetchJson<{ summary: { todayCount: number; failedCount: number }; success: boolean }>("/activity/summary"),
    ]).then(([activityPayload, summaryPayload]) => {
      setItems(activityPayload.activities);
      setSummary(summaryPayload.summary);
      setError(null);
    }).catch((err) => {
      setError(err.message);
      showToast({ tone: "error", title: "Activity failed to load", description: err.message });
    });
  }, [showToast]);

  return (
    <AppShell title="Activity" subtitle="Operational activity and error counts are read directly from the backend log.">
      {error ? <div className="mb-4 rounded-3xl border border-rose-200 bg-rose-50 p-4 text-rose-700">{error}</div> : null}
      <div className="mb-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm text-slate-500">Today</p><p className="text-3xl font-black text-slate-900">{summary?.todayCount ?? "—"}</p></div>
        <div className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm text-slate-500">Failed</p><p className="text-3xl font-black text-rose-600">{summary?.failedCount ?? "—"}</p></div>
      </div>
      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.id} className="rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2">
              {(() => {
                const meta = getPlatformMeta(item.platform || "linkedin");
                const Icon = meta.Icon;
                return <Icon className="h-4 w-4 text-slate-500" />;
              })()}
              <p className="font-semibold text-slate-900">{getActionLabel(item.platform || "linkedin", item.action_type)}</p>
            </div>
            <p className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">{getPlatformMeta(item.platform || "linkedin").label}</p>
            <p className="mt-1 text-sm text-slate-600">{item.note || item.campaign_name || "Activity event"}</p>
            <p className="mt-1 text-xs text-slate-500">{new Date(item.executed_at).toLocaleString()}</p>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
