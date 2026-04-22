"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import ConfirmationModal from "@/components/ui/ConfirmationModal";
import { EmptyState, PageSkeleton } from "@/components/ui/Feedback";
import { fetchJson } from "@/lib/api";
import { getPlatformMeta } from "@/lib/platforms";

type Campaign = {
  id: number;
  name: string;
  platform: string;
  status: string;
  steps_count: number;
  leads_count: number;
  updated_at: string;
};

export default function CampaignListPage() {
  const { showToast } = useToast();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [pendingDelete, setPendingDelete] = useState<Campaign | null>(null);
  const [busyAction, setBusyAction] = useState(false);

  const load = () =>
    fetchJson<{ campaigns: Campaign[]; success: boolean }>("/campaigns/list")
      .then((payload) => {
        setCampaigns(payload.campaigns);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
        throw err;
      });

  useEffect(() => {
    load().catch((err) => showToast({ tone: "error", title: "Campaigns failed to load", description: err.message }));
  }, [showToast]);

  async function toggle(campaign: Campaign) {
    try {
      const nextStatus = campaign.status === "active" ? "paused" : "active";
      await fetchJson(`/campaigns/${campaign.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      await load();
      showToast({
        tone: "success",
        title: `Campaign ${nextStatus}`,
        description: `${campaign.name} is now ${nextStatus}.`,
        actionLabel: "Undo",
        onAction: () => {
          fetchJson(`/campaigns/${campaign.id}/status`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: campaign.status }),
          })
            .then(() => load())
            .catch((error) => {
              const message = error instanceof Error ? error.message : "Undo failed.";
              setError(message);
              showToast({ tone: "error", title: "Undo failed", description: message });
            });
        },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Campaign update failed.";
      setError(message);
      showToast({ tone: "error", title: "Campaign update failed", description: message });
    }
  }

  async function remove(campaignId: number) {
    try {
      setBusyAction(true);
      const campaign = campaigns.find((item) => item.id === campaignId);
      await fetchJson(`/campaigns/${campaignId}`, { method: "DELETE" });
      await load();
      setPendingDelete(null);
      showToast({ tone: "success", title: "Campaign deleted", description: campaign ? `${campaign.name} was removed.` : "Campaign was removed." });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Campaign deletion failed.";
      setError(message);
      showToast({ tone: "error", title: "Campaign deletion failed", description: message });
    } finally {
      setBusyAction(false);
    }
  }

  return (
    <AppShell title="Campaign List" subtitle="Current campaign state, counts, and lifecycle actions all come from the backend.">
      {error ? <div className="mb-4 rounded-3xl border border-rose-200 bg-rose-50 p-4 text-rose-700">{error}</div> : null}
      {loading ? <PageSkeleton cards={3} /> : null}
      {!loading ? <div className="grid gap-4">
        {campaigns.map((campaign) => (
          <div key={campaign.id} className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                  {(() => {
                    const meta = getPlatformMeta(campaign.platform);
                    const Icon = meta.Icon;
                    return (
                      <>
                        <Icon className="h-4 w-4" />
                        <span>{meta.label}</span>
                      </>
                    );
                  })()}
                </div>
                <Link href={`/campaigns/${campaign.id}`} className="text-xl font-black text-slate-900 hover:text-sky-700">
                  {campaign.name}
                </Link>
                <p className="mt-1 text-sm text-slate-600">
                  {campaign.steps_count} steps • {campaign.leads_count} attached leads
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <span className="rounded-full bg-slate-100 px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-600">
                  {campaign.status}
                </span>
                <button type="button" onClick={() => toggle(campaign)} className="rounded-2xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">
                  {campaign.status === "active" ? "Pause" : "Resume"}
                </button>
                <button type="button" onClick={() => setPendingDelete(campaign)} className="rounded-2xl border border-rose-300 px-4 py-2 text-sm font-semibold text-rose-700">
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
        {!campaigns.length ? (
          <EmptyState
            title="No campaigns yet"
            description="Create your first campaign to start tracking performance, attached leads, and activity."
            action={<Link href="/campaigns" className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white">Open builder</Link>}
          />
        ) : null}
      </div> : null}
      <ConfirmationModal
        open={Boolean(pendingDelete)}
        title="Delete campaign?"
        description={pendingDelete ? `Delete ${pendingDelete.name}. This removes the campaign from the current workspace.` : ""}
        confirmLabel="Delete campaign"
        tone="danger"
        busy={busyAction}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            remove(pendingDelete.id);
          }
        }}
      />
    </AppShell>
  );
}
