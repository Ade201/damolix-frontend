"use client";

import { useEffect, useMemo, useState } from "react";
import { Download } from "lucide-react";

import AppShell from "@/components/AppShell";
import ConfirmationModal from "@/components/ui/ConfirmationModal";
import { EmptyState, PageSkeleton } from "@/components/ui/Feedback";
import AiAssistantPanel from "@/components/AiAssistantPanel";

import { useToast } from "@/components/ToastProvider";

import { apiUrl, fetchJson } from "@/lib/api";
import { getStoredToken } from "@/lib/auth";

type Lead = {
  id: number;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  title: string | null;
  company: string | null;
  platform: string | null;
  campaign_name: string | null;
  replied: boolean;
  ignored: boolean;
};

type Campaign = {
  id: number;
  name: string;
};

function humanName(lead: Lead) {
  return (
    [lead.first_name, lead.last_name].filter(Boolean).join(" ") ||
    lead.email ||
    `Lead ${lead.id}`
  );
}

export default function LeadsPage() {
  const { showToast } = useToast();

  const [leads, setLeads] = useState<Lead[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selected, setSelected] = useState<number[]>([]);

  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] =
    useState<string | null>(null);

  const [pendingDeleteLead, setPendingDeleteLead] =
    useState<Lead | null>(null);

  const [assistantOpen, setAssistantOpen] =
    useState(false);

  const [aiBusy, setAiBusy] = useState(false);

  const [aiData, setAiData] = useState({
    openers: [] as string[],
    intentScore: null as number | null,
  });

  /* LOAD DATA */

  async function loadLeads() {
    const payload = await fetchJson<{
      leads: Lead[];
    }>("/leads");

    setLeads(payload.leads);
  }

  async function loadCampaigns() {
    const payload = await fetchJson<{
      campaigns: Campaign[];
    }>("/campaigns/list");

    setCampaigns(payload.campaigns);
  }

  async function loadAll() {
    try {
      setLoading(true);

      await Promise.all([
        loadLeads(),
        loadCampaigns(),
      ]);
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  /* SELECTED LEAD */

  const focusLead = useMemo(
    () =>
      leads.find((lead) =>
        selected.includes(lead.id)
      ) || null,
    [leads, selected]
  );

  /* RUN AI */

  async function runAiForLead() {
    if (!focusLead) return;

    setAiBusy(true);

    try {
      const payload =
        await fetchJson<any>(
          "/ai/openers",
          {
            method: "POST",
            headers: {
              "Content-Type":
                "application/json",
            },
            body: JSON.stringify({
              lead: focusLead,
            }),
          }
        );

      setAiData({
        openers:
          payload?.suggestion?.items ||
          [],
        intentScore:
          payload?.suggestion?.score ??
          null,
      });

      showToast({
        tone: "success",
        title: "AI suggestions ready",
      });
    } catch (err: any) {
      showToast({
        tone: "error",
        title: "AI failed",
        description: err.message,
      });
    } finally {
      setAiBusy(false);
    }
  }

  /* EXPORT CSV */

  async function exportResults() {
    try {
      const token = getStoredToken();

      const response = await fetch(
        apiUrl("/leads/export"),
        {
          credentials: "include",
          headers: token
            ? {
                Authorization: `Bearer ${token}`,
              }
            : {},
        }
      );

      if (!response.ok)
        throw new Error("Export failed");

      const blob =
        await response.blob();

      const url =
        window.URL.createObjectURL(blob);

      const anchor =
        document.createElement("a");

      anchor.href = url;
      anchor.download =
        "lead-results.csv";

      anchor.click();

      window.URL.revokeObjectURL(
        url
      );

      showToast({
        tone: "success",
        title: "Export started",
      });
    } catch (err: any) {
      showToast({
        tone: "error",
        title: "Export failed",
        description: err.message,
      });
    }
  }

  /* DELETE LEAD */

  async function removeLead(id: number) {
    await fetchJson(`/leads/${id}`, {
      method: "DELETE",
    });

    await loadLeads();

    setPendingDeleteLead(null);

    showToast({
      tone: "success",
      title: "Lead deleted",
    });
  }

  /* ATTACH LEADS */

  async function attach(
    campaignId: number
  ) {
    await fetchJson(
      `/campaigns/${campaignId}/leads/attach`,
      {
        method: "POST",
        headers: {
          "Content-Type":
            "application/json",
        },
        body: JSON.stringify({
          leadIds: selected,
        }),
      }
    );

    setSelected([]);

    await loadLeads();

    showToast({
      tone: "success",
      title: "Leads attached",
    });
  }

  return (
    <AppShell
      title="Leads"
      subtitle="Search, review, enrich, and activate leads."
    >
      {errorMessage && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-700">
          {errorMessage}
        </div>
      )}

      {loading ? (
        <PageSkeleton cards={3} />
      ) : (
        <>
          {/* EXPORT */}

          <div className="mb-6">
            <button
              onClick={exportResults}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white"
            >
              <Download size={16} />
              Export CSV
            </button>
          </div>

          {/* ATTACH */}

          <div className="mb-6 flex gap-3 flex-wrap">
            {campaigns.map(
              (campaign) => (
                <button
                  key={campaign.id}
                  onClick={() =>
                    attach(campaign.id)
                  }
                  className="rounded-xl border px-4 py-2 text-sm"
                >
                  Attach to{" "}
                  {campaign.name}
                </button>
              )
            )}
          </div>

          {/* LEADS LIST */}

          <div className="space-y-4">
            {leads.map((lead) => (
              <div
                key={lead.id}
                className="rounded-2xl border bg-white p-5 shadow-sm"
              >
                <div className="flex justify-between">
                  <label className="flex gap-3">
                    <input
                      type="checkbox"
                      checked={selected.includes(
                        lead.id
                      )}
                      onChange={() => {
                        setSelected([
                          lead.id,
                        ]);

                        setAssistantOpen(
                          true
                        );

                        runAiForLead();
                      }}
                    />

                    <div>
                      <p className="font-semibold">
                        {humanName(
                          lead
                        )}
                      </p>

                      <p className="text-sm text-slate-500">
                        {lead.title} •{" "}
                        {lead.company}
                      </p>
                    </div>
                  </label>

                  <button
                    onClick={() =>
                      setPendingDeleteLead(
                        lead
                      )
                    }
                    className="rounded-xl border border-rose-300 px-3 py-1 text-sm text-rose-700"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}

            {!leads.length && (
              <EmptyState
                title="No leads yet"
                description="Import or search leads to begin."
              />
            )}
          </div>
        </>
      )}

      {/* AI PANEL */}

      {focusLead && (
        <AiAssistantPanel
          open={assistantOpen}
          onClose={() =>
            setAssistantOpen(false)
          }
          leadName={humanName(
            focusLead
          )}
          openers={aiData.openers}
          intentScore={
            aiData.intentScore
          }
        />
      )}

      {/* DELETE MODAL */}

      <ConfirmationModal
        open={Boolean(
          pendingDeleteLead
        )}
        title="Delete lead?"
        description={
          pendingDeleteLead
            ? humanName(
                pendingDeleteLead
              )
            : ""
        }
        confirmLabel="Delete"
        tone="danger"
        onClose={() =>
          setPendingDeleteLead(null)
        }
        onConfirm={() =>
          pendingDeleteLead &&
          removeLead(
            pendingDeleteLead.id
          )
        }
      />
    </AppShell>
  );
}
