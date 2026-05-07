"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import ConfirmationModal from "@/components/ui/ConfirmationModal";
import {
  EmptyState,
  InlineLoading,
  PageSkeleton,
} from "@/components/ui/Feedback";
import { apiUrl, fetchJson } from "@/lib/api";

type Campaign = {
  id: number;
  name: string;
};

type HistoryItem = {
  id: number;
  filename: string;
  inserted_rows: number;
  updated_rows: number;
  attached_rows: number;
  created_at: string;
};

function previewColumns(
  preview: Record<string, unknown>[]
) {
  const firstRow = preview[0];
  if (!firstRow) return [];
  return Object.keys(firstRow).slice(0, 6);
}

export default function ImportPage() {
  const { showToast } = useToast();

  const [campaigns, setCampaigns] =
    useState<Campaign[]>([]);
  const [history, setHistory] =
    useState<HistoryItem[]>([]);

  const [campaignId, setCampaignId] =
    useState("");

  const [file, setFile] =
    useState<File | null>(null);

  const [preview, setPreview] = useState<
    Record<string, unknown>[]
  >([]);

  const [errorMessage, setErrorMessage] =
    useState<string | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [previewing, setPreviewing] =
    useState(false);

  const [importing, setImporting] =
    useState(false);

  const [clearingHistory, setClearingHistory] =
    useState(false);

  const [confirmClearOpen, setConfirmClearOpen] =
    useState(false);

  const columns = previewColumns(preview);

  /* LOAD DATA */

  const load = async () => {
    try {
      const [
        campaignPayload,
        historyPayload,
      ] = await Promise.all([
        fetchJson<{
          campaigns: Campaign[];
        }>("/campaigns/list"),

        fetchJson<{
          history: HistoryItem[];
        }>("/import/history"),
      ]);

      setCampaigns(
        campaignPayload.campaigns
      );

      setHistory(
        historyPayload.history
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Import data failed to load.";

      setErrorMessage(message);

      showToast({
        tone: "error",
        title: "Import data failed",
        description: message,
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  /* PREVIEW */

  async function runPreview() {
    if (!file) return;

    setPreviewing(true);

    try {
      const form = new FormData();

      form.append("file", file);

      if (campaignId)
        form.append(
          "campaignId",
          campaignId
        );

      const response = await fetch(
        apiUrl("/import/preview"),
        {
          method: "POST",
          credentials: "include",
          body: form,
        }
      );

      const payload =
        await response.json();

      if (!response.ok)
        throw new Error(
          payload.error ||
            "Preview failed"
        );

      setPreview(payload.preview || []);

      showToast({
        tone: "info",
        title: "Preview ready",
        description: `Loaded ${
          payload.preview?.length || 0
        } rows`,
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Preview failed";

      setErrorMessage(message);

      showToast({
        tone: "error",
        title: "Preview failed",
        description: message,
      });
    } finally {
      setPreviewing(false);
    }
  }

  /* IMPORT */

  async function commit() {
    if (!file) return;

    setImporting(true);

    try {
      const form = new FormData();

      form.append("file", file);

      if (campaignId)
        form.append(
          "campaignId",
          campaignId
        );

      const response = await fetch(
        apiUrl("/import/csv"),
        {
          method: "POST",
          credentials: "include",
          body: form,
        }
      );

      const payload =
        await response.json();

      if (!response.ok)
        throw new Error(
          payload.error ||
            "Import failed"
        );

      setFile(null);
      setPreview([]);

      await load();

      showToast({
        tone: "success",
        title: "Import completed",
        description: `Inserted ${
          payload.inserted_rows
        }, updated ${
          payload.updated_rows
        }, attached ${
          payload.attached_rows || 0
        }.`,
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Import failed";

      setErrorMessage(message);

      showToast({
        tone: "error",
        title: "Import failed",
        description: message,
      });
    } finally {
      setImporting(false);
    }
  }

  /* CLEAR HISTORY */

  async function clearHistory() {
    setClearingHistory(true);

    try {
      const payload =
        await fetchJson<{
          deleted: number;
          message: string;
        }>("/import/history", {
          method: "DELETE",
        });

      await load();

      setConfirmClearOpen(false);

      showToast({
        tone: "success",
        title: "Import history updated",
        description:
          payload.deleted
            ? `Removed ${payload.deleted} records`
            : payload.message,
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Clear failed";

      setErrorMessage(message);

      showToast({
        tone: "error",
        title: "History clear failed",
        description: message,
      });
    } finally {
      setClearingHistory(false);
    }
  }

  return (
    <AppShell
      title="CSV Import"
      subtitle="Preview CSV rows before committing leads to the workspace."
    >
      {errorMessage && (
        <div className="mb-4 rounded-3xl border border-rose-200 bg-rose-50 p-4 text-rose-700">
          {errorMessage}
        </div>
      )}

      {loading ? (
        <PageSkeleton cards={2} />
      ) : (
        <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
          {/* IMPORT PANEL */}

          <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <input
              type="file"
              accept=".csv"
              onChange={(e) =>
                setFile(
                  e.target.files?.[0] || null
                )
              }
            />

            <select
              className="mt-4 rounded-2xl border border-slate-200 px-4 py-3"
              value={campaignId}
              onChange={(e) =>
                setCampaignId(
                  e.target.value
                )
              }
            >
              <option value="">
                Import without campaign
              </option>

              {campaigns.map(
                (campaign) => (
                  <option
                    key={campaign.id}
                    value={campaign.id}
                  >
                    {campaign.name}
                  </option>
                )
              )}
            </select>

            <div className="mt-4 flex gap-3">
              <button
                onClick={runPreview}
                disabled={!file || previewing}
                className="rounded-2xl border px-4 py-3 text-sm font-semibold"
              >
                {previewing
                  ? "Previewing…"
                  : "Preview"}
              </button>

              <button
                onClick={commit}
                disabled={!file || importing}
                className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white"
              >
                {importing
                  ? "Importing…"
                  : "Import CSV"}
              </button>
            </div>

            {(previewing ||
              importing) && (
              <InlineLoading
                label={
                  previewing
                    ? "Preparing preview"
                    : "Importing rows"
                }
              />
            )}

            {/* PREVIEW TABLE */}

            {preview.length > 0 && (
              <div className="mt-6 overflow-x-auto">
                <table className="min-w-full">
                  <thead>
                    <tr>
                      {columns.map(
                        (column) => (
                          <th
                            key={column}
                            className="px-4 py-2 text-left text-xs uppercase text-slate-500"
                          >
                            {column}
                          </th>
                        )
                      )}
                    </tr>
                  </thead>

                  <tbody>
                    {preview
                      .slice(0, 8)
                      .map((row, i) => (
                        <tr key={i}>
                          {columns.map(
                            (column) => (
                              <td
                                key={column}
                                className="px-4 py-2 text-sm"
                              >
                                {String(
                                  row[column] ??
                                    "—"
                                )}
                              </td>
                            )
                          )}
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}

            {!preview.length && (
              <EmptyState
                title="No preview yet"
                description="Upload a CSV and preview rows before importing."
              />
            )}
          </section>

          {/* HISTORY PANEL */}

          <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex justify-between">
              <h2 className="text-xl font-black">
                Import History
              </h2>

              <button
                onClick={() =>
                  setConfirmClearOpen(true)
                }
                disabled={
                  !history.length
                }
                className="text-rose-600"
              >
                Clear history
              </button>
            </div>

            <div className="mt-5 space-y-3">
              {history.map(
                (item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-slate-50 p-4"
                  >
                    <p className="font-semibold">
                      {item.filename}
                    </p>

                    <p className="text-sm text-slate-600">
                      +{
                        item.inserted_rows
                      } inserted •{" "}
                      {
                        item.updated_rows
                      } updated •{" "}
                      {
                        item.attached_rows
                      } attached
                    </p>

                    <p className="text-xs text-slate-500">
                      {new Date(
                        item.created_at
                      ).toLocaleString()}
                    </p>
                  </div>
                )
              )}

              {!history.length && (
                <EmptyState
                  title="No imports yet"
                  description="Completed imports appear here."
                />
              )}
            </div>
          </section>
        </div>
      )}

      <ConfirmationModal
        open={confirmClearOpen}
        title="Clear import history?"
        description="This removes history only — not imported leads."
        confirmLabel="Clear history"
        tone="danger"
        busy={clearingHistory}
        onClose={() =>
          setConfirmClearOpen(false)
        }
        onConfirm={clearHistory}
      />
    </AppShell>
  );
}
