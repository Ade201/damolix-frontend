"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Users } from "lucide-react";
import AppShell from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import { EmptyState } from "@/components/ui/Feedback";
import { Pill, ShellSection, SurfaceCard, ToolbarButton } from "@/components/ui/DamolixPrimitives";
import { fetchJson } from "@/lib/api";

type Lead = {
  id: number;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  source_filename: string | null;
};
type CampaignPayload = { success: boolean; campaign: { id: number; name: string }; leadCount: number };
type ImportHistoryItem = { id: number; filename: string | null; created_at: string };

export default function AttachLeadsPage() {
  const params = useParams<{ id: string }>();
  const { showToast } = useToast();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [history, setHistory] = useState<ImportHistoryItem[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sourceFilename, setSourceFilename] = useState("");
  const [recentImportOnly, setRecentImportOnly] = useState(false);
  const [campaignSummary, setCampaignSummary] = useState<CampaignPayload | null>(null);

  const loadLeads = async (options?: { sourceFilename?: string; recentImportOnly?: boolean }) => {
    const selectedSource = options?.sourceFilename ?? sourceFilename;
    const useRecentImport = options?.recentImportOnly ?? recentImportOnly;
    const query = new URLSearchParams();
    if (selectedSource) {
      query.set("source_filename", selectedSource);
    } else if (useRecentImport) {
      query.set("recent_import", "1");
    }

    const path = query.toString() ? `/leads/list?${query.toString()}` : "/leads/list";
    const payload = await fetchJson<{ leads: Lead[]; success: boolean }>(path);
    setLeads(payload.leads);
    setErrorMessage(null);
  };

  const loadCampaign = async () => {
    const payload = await fetchJson<CampaignPayload>(`/campaigns/${params.id}`);
    setCampaignSummary(payload);
  };

  useEffect(() => {
    Promise.all([
      loadLeads(),
      loadCampaign(),
      fetchJson<{ history: ImportHistoryItem[]; success: boolean }>("/import/history").then((payload) => setHistory(payload.history)),
    ]).catch((err) => {
      setErrorMessage(err.message);
      showToast({ tone: "error", title: "Attach page failed to load", description: err.message });
    });
  }, [params.id, showToast]);

  async function attach() {
    try {
      await fetchJson(`/campaigns/${params.id}/leads/attach`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadIds: selected }),
      });
      await Promise.all([loadLeads(), loadCampaign()]);
      setSelected([]);
      showToast({
        tone: "success",
        title: "Leads attached",
        description: `${selected.length} lead${selected.length === 1 ? "" : "s"} attached to ${campaignSummary?.campaign.name || "campaign"}.`,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Attach failed.";
      setErrorMessage(message);
      showToast({ tone: "error", title: "Attach failed", description: message });
    }
  }

  const sourceOptions = history
    .map((item) => item.filename)
    .filter((filename, index, values): filename is string => Boolean(filename) && values.indexOf(filename) === index);

  return (
    <AppShell
      title="Attach Leads"
      subtitle={campaignSummary ? `${campaignSummary.campaign.name} currently has ${campaignSummary.leadCount} attached leads from backend data.` : "This page uses the backend campaign attachment flow rather than frontend-only requests."}
      actions={<ToolbarButton type="button" onClick={attach} disabled={!selected.length}>Attach selected leads</ToolbarButton>}
    >
      {errorMessage ? <div className="mb-4 rounded-[1.6rem] border border-rose-200/80 bg-rose-50/90 p-4 text-rose-700">{errorMessage}</div> : null}

      <SurfaceCard className="mb-4 p-5">
        <ShellSection
          eyebrow="Lead assignment"
          title="Curate the cohort before attaching"
          description="Filter by source file or recency, then attach a precise list to this sequence."
          actions={campaignSummary ? <Pill tone="dark">{campaignSummary.campaign.name}</Pill> : undefined}
        />
        <div className="mt-6 grid gap-3 lg:grid-cols-[1fr_auto_auto]">
          <select
            className="rounded-[1.15rem] border border-slate-200/80 bg-white/90 px-4 py-3 text-sm text-slate-700"
            value={sourceFilename}
            onChange={(event) => {
              const nextValue = event.target.value;
              setSourceFilename(nextValue);
              if (nextValue) setRecentImportOnly(false);
              loadLeads({ sourceFilename: nextValue, recentImportOnly: false }).catch((err) => {
                setErrorMessage(err.message);
                showToast({ tone: "error", title: "Lead filter failed", description: err.message });
              });
            }}
          >
            <option value="">All lead sources</option>
            {sourceOptions.map((filename) => (
              <option key={filename} value={filename}>
                {filename}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              const nextValue = !recentImportOnly;
              setRecentImportOnly(nextValue);
              if (nextValue) setSourceFilename("");
              loadLeads({ sourceFilename: "", recentImportOnly: nextValue }).catch((err) => {
                setErrorMessage(err.message);
                showToast({ tone: "error", title: "Lead filter failed", description: err.message });
              });
            }}
            className={`rounded-[1.15rem] border px-4 py-3 text-sm font-semibold ${recentImportOnly ? "border-sky-300 bg-sky-50 text-sky-700" : "border-slate-300 bg-white/80 text-slate-700"}`}
          >
            {recentImportOnly ? "Showing recent import" : "Filter recent import"}
          </button>
          <button
            type="button"
            onClick={() => {
              setSourceFilename("");
              setRecentImportOnly(false);
              loadLeads({ sourceFilename: "", recentImportOnly: false }).catch((err) => {
                setErrorMessage(err.message);
                showToast({ tone: "error", title: "Lead filter reset failed", description: err.message });
              });
            }}
            className="rounded-[1.15rem] border border-slate-300 bg-white/80 px-4 py-3 text-sm font-semibold text-slate-700"
          >
            Clear filters
          </button>
        </div>
      </SurfaceCard>

      <div className="space-y-3">
        {leads.map((lead) => (
          <label key={lead.id} className="flex items-center justify-between rounded-[1.5rem] border border-slate-200/80 bg-white/85 p-4 shadow-[0_24px_60px_-42px_rgba(15,23,42,0.35)]">
            <div>
              <p className="font-semibold text-slate-900">{[lead.first_name, lead.last_name].filter(Boolean).join(" ") || lead.email || `Lead ${lead.id}`}</p>
              <p className="text-sm text-slate-600">{lead.email || "No email"}</p>
              {lead.source_filename ? <p className="text-xs text-slate-500">Imported from {lead.source_filename}</p> : null}
            </div>
            <input
              type="checkbox"
              checked={selected.includes(lead.id)}
              onChange={() =>
                setSelected((current) =>
                  current.includes(lead.id) ? current.filter((item) => item !== lead.id) : [...current, lead.id],
                )
              }
            />
          </label>
        ))}
      </div>

      {!leads.length ? (
        <EmptyState
          title="No leads available"
          description="Import leads or relax the filters to attach a cohort to this campaign."
          icon={Users}
        />
      ) : null}
    </AppShell>
  );
}
