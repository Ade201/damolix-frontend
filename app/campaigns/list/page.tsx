"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Activity, Layers3, PlayCircle, PauseCircle, Trash2 } from "lucide-react";
import AppShell from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import ConfirmationModal from "@/components/ui/ConfirmationModal";
import { EmptyState, PageSkeleton } from "@/components/ui/Feedback";
import { MetricTile, Pill, ShellSection, SurfaceCard, ToolbarButton } from "@/components/ui/DamolixPrimitives";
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

function formatDate(value: string) {
  return new Date(value).toLocaleString();
}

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

  const active = campaigns.filter((campaign) => campaign.status === "active").length;
  const paused = campaigns.filter((campaign) => campaign.status === "paused").length;
  const totalLeads = campaigns.reduce((sum, item) => sum + item.leads_count, 0);

  return (
    <AppShell
      title="Campaign List"
      subtitle="Every live sequence, platform mix, and lifecycle action in one premium operating view."
      actions={<Link href="/campaigns" className="damolix-button-primary">Open builder</Link>}
    >
      {error ? <div className="mb-4 rounded-[1.6rem] border border-rose-200/80 bg-rose-50/95 p-4 text-rose-700">{error}</div> : null}
      {loading ? <PageSkeleton cards={3} /> : null}
      {!loading ? (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <MetricTile label="Total campaigns" value={campaigns.length} note="All workspace sequences" icon={Layers3} />
            <MetricTile label="Active" value={active} note="Currently running" icon={PlayCircle} accent="mint" />
            <MetricTile label="Paused" value={paused} note="Ready to resume" icon={PauseCircle} accent="amber" />
            <MetricTile label="Attached leads" value={totalLeads} note="Across all campaigns" icon={Activity} accent="violet" />
          </div>

          <SurfaceCard className="p-5">
            <ShellSection
              eyebrow="Campaign ops"
              title="Every live sequence in one premium workspace"
              description="Review lifecycle, lead attachment, and platform mix without digging through cluttered cards."
            />
          </SurfaceCard>

          <div className="grid gap-4">
            {campaigns.map((campaign) => {
              const meta = getPlatformMeta(campaign.platform);
              const Icon = meta.Icon;
              return (
                <SurfaceCard key={campaign.id} className="p-5">
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0">
                      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                        <div className="flex items-center gap-2">
                          <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
                            <Icon className="h-4 w-4" />
                          </div>
                          <span>{meta.label}</span>
                        </div>
                        <Pill tone={campaign.status === "active" ? "success" : campaign.status === "paused" ? "warning" : "default"}>{campaign.status}</Pill>
                      </div>
                      <Link href={`/campaigns/${campaign.id}`} className="text-2xl font-black tracking-tight text-slate-950 transition hover:text-sky-700">
                        {campaign.name}
                      </Link>
                      <p className="mt-2 text-sm leading-7 text-slate-600">
                        {campaign.steps_count} steps · {campaign.leads_count} attached leads · Updated {formatDate(campaign.updated_at)}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <Link href={`/campaigns/${campaign.id}`} className="damolix-button-secondary">Open</Link>
                      <ToolbarButton type="button" tone="secondary" onClick={() => toggle(campaign)}>
                        {campaign.status === "active" ? "Pause" : "Resume"}
                      </ToolbarButton>
                      <ToolbarButton
                        type="button"
                        tone="ghost"
                        onClick={() => setPendingDelete(campaign)}
                        className="border-rose-200 text-rose-700 hover:border-rose-300 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                        Delete
                      </ToolbarButton>
                    </div>
                  </div>
                </SurfaceCard>
              );
            })}

            {!campaigns.length ? (
              <EmptyState
                title="No campaigns yet"
                description="Create your first campaign to start tracking performance, attached leads, and activity."
                action={<Link href="/campaigns" className="damolix-button-primary">Open builder</Link>}
              />
            ) : null}
          </div>
        </div>
      ) : null}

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
