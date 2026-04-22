"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import ConfirmationModal from "@/components/ui/ConfirmationModal";
import { EmptyState, InlineLoading, PageSkeleton } from "@/components/ui/Feedback";
import { apiUrl, fetchJson } from "@/lib/api";

type Campaign = { id: number; name: string };
type HistoryItem = { id: number; filename: string; inserted_rows: number; updated_rows: number; attached_rows: number; created_at: string };

function previewColumns(preview: Record<string, unknown>[]) {
  const firstRow = preview[0];
  if (!firstRow) return [];
  return Object.keys(firstRow).slice(0, 6);
}

export default function ImportPage() {
  const { showToast } = useToast();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [campaignId, setCampaignId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<Record<string, unknown>[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [previewing, setPreviewing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [clearingHistory, setClearingHistory] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const columns = previewColumns(preview);

  const load = async () => {
    const [campaignPayload, historyPayload] = await Promise.all([
      fetchJson<{ campaigns: Campaign[]; success: boolean }>("/campaigns/list"),
      fetchJson<{ history: HistoryItem[]; success: boolean }>("/import/history"),
    ]);
    setCampaigns(campaignPayload.campaigns);
    setHistory(historyPayload.history);
    setLoading(false);
  };

  useEffect(() => {
    load().catch((err) => {
      setErrorMessage(err.message);
      setLoading(false);
      showToast({ tone: "error", title: "Import data failed to load", description: err.message });
    });
  }, [showToast]);

  async function runPreview() {
    if (!file) return;
    setPreviewing(true);
    const form = new FormData();
    form.append("file", file);
    form.append("campaignId", campaignId);
    const response = await fetch(apiUrl("/import/preview"), { method: "POST", body: form });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Preview failed");
    setPreview(payload.preview || []);
    setErrorMessage(null);
    showToast({ tone: "info", title: "Preview ready", description: `Loaded ${payload.preview?.length || 0} rows for review.` });
    setPreviewing(false);
  }

  async function commit() {
    if (!file) return;
    setImporting(true);
    const form = new FormData();
    form.append("file", file);
    form.append("campaignId", campaignId);
    const response = await fetch(apiUrl("/import/csv"), { method: "POST", body: form });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Import failed");
    setErrorMessage(null);
    setFile(null);
    setPreview([]);
    await load();
    showToast({
      tone: "success",
      title: "Import completed",
      description: `Inserted ${payload.inserted_rows} leads, updated ${payload.updated_rows}, attached ${payload.attached_rows || 0}.`,
    });
    setImporting(false);
  }

  async function clearHistory() {
    setClearingHistory(true);
    try {
      const payload = await fetchJson<{ deleted: number; message: string }>("/import/history", { method: "DELETE" });
      await load();
      setConfirmClearOpen(false);
      showToast({
        tone: "success",
        title: "Import history updated",
        description: payload.deleted ? `Removed ${payload.deleted} import record${payload.deleted === 1 ? "" : "s"}.` : payload.message,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Import history clear failed.";
      setErrorMessage(message);
      showToast({ tone: "error", title: "Import history clear failed", description: message });
    } finally {
      setClearingHistory(false);
    }
  }

  return (
    <AppShell title="CSV Import" subtitle="Preview and commit imports through backend-managed parsing and import history.">
      {errorMessage ? <div className="mb-4 rounded-3xl border border-rose-200 bg-rose-50 p-4 text-rose-700">{errorMessage}</div> : null}
      {loading ? <PageSkeleton cards={2} /> : null}
      {!loading ? <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
          <div className="grid gap-4">
            <input type="file" accept=".csv" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            <select className="rounded-2xl border border-slate-200 px-4 py-3" value={campaignId} onChange={(e) => setCampaignId(e.target.value)}>
              <option value="">Import without campaign attachment</option>
              {campaigns.map((campaign) => (
                <option key={campaign.id} value={campaign.id}>
                  {campaign.name}
                </option>
              ))}
            </select>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() =>
                  runPreview().catch((err) => {
                    setErrorMessage(err.message);
                    setPreviewing(false);
                    showToast({ tone: "error", title: "Preview failed", description: err.message });
                  })
                }
                disabled={!file || previewing || importing}
                className="rounded-2xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 disabled:opacity-60"
              >
                {previewing ? "Previewing…" : "Preview"}
              </button>
              <button
                type="button"
                onClick={() =>
                  commit().catch((err) => {
                    setErrorMessage(err.message);
                    setImporting(false);
                    showToast({ tone: "error", title: "Import failed", description: err.message });
                  })
                }
                disabled={!file || importing || previewing}
                className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
              >
                {importing ? "Importing…" : "Import CSV"}
              </button>
            </div>
            {previewing || importing ? <InlineLoading label={previewing ? "Preparing preview" : "Importing rows"} /> : null}
          </div>

          <div className="mt-6 space-y-4">
            {preview.length ? (
              <>
                <div className="rounded-[1.5rem] border border-slate-200 bg-slate-50/80 p-4">
                  <p className="text-sm font-semibold text-slate-900">Preview summary</p>
                  <p className="mt-2 text-sm text-slate-600">
                    Reviewing {preview.length} mapped row{preview.length === 1 ? "" : "s"} before committing to the workspace.
                  </p>
                </div>
                <div className="overflow-hidden rounded-[1.5rem] border border-slate-200">
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200 bg-white">
                      <thead className="bg-slate-50">
                        <tr>
                          {columns.map((column) => (
                            <th key={column} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                              {column.replace(/_/g, " ")}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {preview.slice(0, 8).map((row, index) => (
                          <tr key={index}>
                            {columns.map((column) => (
                              <td key={column} className="px-4 py-3 text-sm text-slate-700">
                                {String(row[column] ?? "—")}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            ) : null}
            {!preview.length ? <EmptyState title="No preview yet" description="Upload a CSV and run preview to inspect mapped rows before committing the import." /> : null}
          </div>
        </section>

        <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h2 className="text-xl font-black text-slate-900">Import History</h2>
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              disabled={!history.length || clearingHistory}
              className="rounded-2xl border border-rose-300 px-4 py-3 text-sm font-semibold text-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {clearingHistory ? "Clearing…" : "Clear history"}
            </button>
          </div>
          <div className="mt-5 space-y-3">
            {history.map((item) => (
              <div key={item.id} className="rounded-2xl bg-slate-50 p-4">
                <p className="font-semibold text-slate-900">{item.filename}</p>
                <p className="mt-1 text-sm text-slate-600">
                  +{item.inserted_rows} inserted • {item.updated_rows} updated • {item.attached_rows} attached
                </p>
                <p className="mt-1 text-xs text-slate-500">{new Date(item.created_at).toLocaleString()}</p>
              </div>
            ))}
            {!history.length ? <EmptyState title="No imports recorded yet" description="Completed imports will appear here with inserted, updated, and attached row counts." /> : null}
          </div>
        </section>
      </div> : null}
      <ConfirmationModal
        open={confirmClearOpen}
        title="Clear import history?"
        description="This removes recorded import history for the current workspace. Imported leads remain in the database."
        confirmLabel="Clear history"
        tone="danger"
        busy={clearingHistory}
        onClose={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          clearHistory();
        }}
      />
    </AppShell>
  );
}
