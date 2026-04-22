"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import { EmptyState, PageSkeleton } from "@/components/ui/Feedback";
import { fetchJson } from "@/lib/api";
import { getActionLabel, getPlatformMeta } from "@/lib/platforms";

type Payload = {
  success: boolean;
  campaign: { id: number; name: string; status: string; description: string | null; platform: string };
  steps: Array<{ id: number; step_order: number; action_type: string; platform?: string; message: string | null; delay_value: number }>;
  leads: Array<{ id: number; first_name: string | null; last_name: string | null; email: string | null }>;
  activity: Array<{ id: number; action_type: string; executed_at: string; note: string | null; platform?: string | null }>;
};

export default function CampaignDetailPage() {
  const params = useParams<{ id: string }>();
  const { showToast } = useToast();
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = () =>
    fetchJson<Payload>(`/campaigns/${params.id}`)
      .then((payload) => {
        setData(payload);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });

  useEffect(() => {
    load();
  }, [params.id]);

  async function toggleStatus() {
    if (!data) return;
    setSaving(true);
    try {
      const nextStatus = data.campaign.status === "active" ? "paused" : "active";
      await fetchJson(`/campaigns/${params.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      await load();
      showToast({ tone: "success", title: `Campaign ${nextStatus}`, description: `${data.campaign.name} is now ${nextStatus}.` });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Status update failed.";
      setError(message);
      showToast({ tone: "error", title: "Status update failed", description: message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell
      title={data?.campaign.name || "Campaign detail"}
      subtitle={data?.campaign.description || "Inspect attached leads, sequence steps, and campaign activity from the backend source of truth."}
      actions={
        <>
          <Link href={`/campaigns/${params.id}/attach-leads`} className="rounded-2xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700">
            Attach leads
          </Link>
          <button type="button" onClick={toggleStatus} disabled={saving} className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">
            {saving ? "Saving…" : data?.campaign.status === "active" ? "Pause" : "Resume"}
          </button>
        </>
      }
    >
      {error ? <div className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-rose-700">{error}</div> : null}
      {loading ? (
        <PageSkeleton cards={2} />
      ) : data ? (
        <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
          <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center gap-3">
              {(() => {
                const meta = getPlatformMeta(data.campaign.platform);
                const Icon = meta.Icon;
                return (
                  <>
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">{meta.label}</p>
                      <p className="text-sm text-slate-600">{data.campaign.status}</p>
                    </div>
                  </>
                );
              })()}
            </div>
            <h2 className="text-xl font-black text-slate-900">Sequence</h2>
            <div className="mt-5 space-y-3">
              {data.steps.map((step) => (
                <div key={step.id} className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-sm font-semibold text-slate-900">
                    Step {step.step_order}: {getActionLabel(step.platform || data.campaign.platform, step.action_type)}
                  </p>
                  <p className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">{getPlatformMeta(step.platform || data.campaign.platform).label}</p>
                  <p className="mt-2 text-sm text-slate-600">{step.message || "No message"}</p>
                  <p className="mt-2 text-xs uppercase tracking-[0.18em] text-slate-500">Delay {step.delay_value} min</p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black text-slate-900">Attached Leads</h2>
            <div className="mt-5 space-y-3">
              {data.leads.length ? (
                data.leads.map((lead) => (
                  <div key={lead.id} className="rounded-2xl bg-slate-50 p-4">
                    <p className="font-semibold text-slate-900">{[lead.first_name, lead.last_name].filter(Boolean).join(" ") || lead.email || `Lead ${lead.id}`}</p>
                    <p className="text-sm text-slate-600">{lead.email || "No email"}</p>
                  </div>
                ))
              ) : (
                <EmptyState title="No leads attached yet" description="Attach leads to turn this sequence into an active workflow." action={<Link href={`/campaigns/${params.id}/attach-leads`} className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white">Attach leads</Link>} />
              )}
            </div>
          </section>

          <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2">
            <h2 className="text-xl font-black text-slate-900">Execution Activity</h2>
            <div className="mt-5 space-y-3">
              {data.activity.length ? (
                data.activity.map((item) => (
                  <div key={item.id} className="rounded-2xl bg-slate-50 p-4">
                    <div className="flex items-center gap-2">
                      {(() => {
                        const meta = getPlatformMeta(item.platform || data.campaign.platform);
                        const Icon = meta.Icon;
                        return <Icon className="h-4 w-4 text-slate-500" />;
                      })()}
                      <p className="font-semibold text-slate-900">{getActionLabel(item.platform || data.campaign.platform, item.action_type)}</p>
                    </div>
                    <p className="text-sm text-slate-600">{item.note || "Campaign event"}</p>
                    <p className="mt-1 text-xs text-slate-500">{new Date(item.executed_at).toLocaleString()}</p>
                  </div>
                ))
              ) : (
                <EmptyState title="No execution history yet" description="Activity will appear here once campaign steps run against attached leads." />
              )}
            </div>
          </section>
        </div>
      ) : (
        <EmptyState title="Campaign unavailable" description="The requested campaign could not be loaded for this workspace." />
      )}
    </AppShell>
  );
}
