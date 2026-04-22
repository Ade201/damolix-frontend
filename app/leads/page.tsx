"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, Save, Search } from "lucide-react";
import AppShell from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import ConfirmationModal from "@/components/ui/ConfirmationModal";
import { EmptyState, PageSkeleton } from "@/components/ui/Feedback";
import { apiUrl, fetchJson } from "@/lib/api";
import { getStoredToken } from "@/lib/auth";
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { validateLeadUpdateInput } = require("../../../shared/contracts.js");

type Lead = {
  id: number;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  title: string | null;
  company: string | null;
  location: string | null;
  industry: string | null;
  platform: string | null;
  campaign_id: number | null;
  campaign_name: string | null;
  replied: boolean;
  ignored: boolean;
  intent: string | null;
  source_filename: string | null;
};

type Campaign = { id: number; name: string };
type ImportHistoryItem = { id: number; filename: string | null; created_at: string };
type SearchFilters = {
  query: string;
  company: string;
  title: string;
  platform: string;
  location: string;
  industry: string;
  intent: string;
  sourceFilename: string;
  recentImportOnly: boolean;
};
type StoredSearch = {
  id: number;
  name?: string;
  query_text: string | null;
  filters: Partial<{
    query: string;
    company: string;
    title: string;
    platform: string;
    location: string;
    industry: string;
    intent: string;
    sourceFilename: string;
    source_filename: string;
    recentImportOnly: boolean;
    recent_import: boolean;
  }>;
  executed_at?: string;
  updated_at?: string;
};

const EMPTY_FILTERS: SearchFilters = {
  query: "",
  company: "",
  title: "",
  platform: "",
  location: "",
  industry: "",
  intent: "",
  sourceFilename: "",
  recentImportOnly: false,
};

function filtersToQuery(filters: SearchFilters) {
  const query = new URLSearchParams();
  if (filters.query) query.set("query", filters.query);
  if (filters.company) query.set("company", filters.company);
  if (filters.title) query.set("title", filters.title);
  if (filters.platform) query.set("platform", filters.platform);
  if (filters.location) query.set("location", filters.location);
  if (filters.industry) query.set("industry", filters.industry);
  if (filters.intent) query.set("intent", filters.intent);
  if (filters.sourceFilename) {
    query.set("source_filename", filters.sourceFilename);
  } else if (filters.recentImportOnly) {
    query.set("recent_import", "1");
  }
  return query;
}

function hydrateFilters(input?: StoredSearch["filters"] | null): SearchFilters {
  return {
    query: String(input?.query || "").trim(),
    company: String(input?.company || "").trim(),
    title: String(input?.title || "").trim(),
    platform: String(input?.platform || "").trim(),
    location: String(input?.location || "").trim(),
    industry: String(input?.industry || "").trim(),
    intent: String(input?.intent || "").trim(),
    sourceFilename: String(input?.sourceFilename || input?.source_filename || "").trim(),
    recentImportOnly: Boolean(input?.recentImportOnly ?? input?.recent_import ?? false),
  };
}

function humanName(lead: Lead) {
  return [lead.first_name, lead.last_name].filter(Boolean).join(" ") || lead.email || `Lead ${lead.id}`;
}

export default function LeadsPage() {
  const { showToast } = useToast();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [history, setHistory] = useState<ImportHistoryItem[]>([]);
  const [savedSearches, setSavedSearches] = useState<StoredSearch[]>([]);
  const [recentSearches, setRecentSearches] = useState<StoredSearch[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [filters, setFilters] = useState<SearchFilters>(EMPTY_FILTERS);
  const [loading, setLoading] = useState(true);
  const [pendingDeleteLead, setPendingDeleteLead] = useState<Lead | null>(null);
  const [pendingDeleteSearch, setPendingDeleteSearch] = useState<StoredSearch | null>(null);
  const [saveName, setSaveName] = useState("");
  const [aiData, setAiData] = useState<{
    openers: string[];
    intentScore: { score: number; rationale: string[] } | null;
    leadScore: { score: number; rationale: string[] } | null;
    reengagement: { suggestion: string; example: string } | null;
    replyLabel: string | null;
  }>({
    openers: [],
    intentScore: null,
    leadScore: null,
    reengagement: null,
    replyLabel: null,
  });
  const [replyDraft, setReplyDraft] = useState("");
  const [aiBusy, setAiBusy] = useState(false);

  const loadSupporting = async () => {
    const [campaignPayload, historyPayload, savedPayload, recentPayload] = await Promise.all([
      fetchJson<{ campaigns: Campaign[] }>("/campaigns/list"),
      fetchJson<{ history: ImportHistoryItem[] }>("/import/history"),
      fetchJson<{ searches: StoredSearch[] }>("/leads/searches/saved"),
      fetchJson<{ searches: StoredSearch[] }>("/leads/searches/recent"),
    ]);
    setCampaigns(campaignPayload.campaigns);
    setHistory(historyPayload.history);
    setSavedSearches(savedPayload.searches);
    setRecentSearches(recentPayload.searches);
  };

  const loadLeads = async (nextFilters: SearchFilters) => {
    const query = filtersToQuery(nextFilters);
    const path = query.toString() ? `/leads?${query.toString()}` : "/leads";
    const payload = await fetchJson<{ leads: Lead[] }>(path);
    setLeads(payload.leads);
    setErrorMessage(null);
    setLoading(false);
    if (query.toString()) {
      const recentPayload = await fetchJson<{ searches: StoredSearch[] }>("/leads/searches/recent");
      setRecentSearches(recentPayload.searches);
    }
    return payload.leads.length;
  };

  useEffect(() => {
    Promise.all([loadLeads(EMPTY_FILTERS), loadSupporting()]).catch((err) => {
      setErrorMessage(err.message);
      setLoading(false);
      showToast({ tone: "error", title: "Leads failed to load", description: err.message });
    });
  }, [showToast]);

  const unattached = useMemo(() => leads.filter((lead) => !lead.campaign_id), [leads]);
  const focusLead = useMemo(() => leads.find((lead) => selected.includes(lead.id)) || leads[0] || null, [leads, selected]);

  async function runSearch(nextFilters = filters, successTitle = "Search updated") {
    try {
      const count = await loadLeads(nextFilters);
      showToast({
        tone: "info",
        title: successTitle,
        description: `${count} result${count === 1 ? "" : "s"} from backend search.`,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Lead search failed.";
      setErrorMessage(message);
      showToast({ tone: "error", title: "Lead search failed", description: message });
    }
  }

  async function attach(campaignId: number) {
    try {
      const campaign = campaigns.find((item) => item.id === campaignId);
      await fetchJson(`/campaigns/${campaignId}/leads/attach`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadIds: selected }),
      });
      setSelected([]);
      await loadLeads(filters);
      showToast({
        tone: "success",
        title: "Leads attached",
        description: `${campaign?.name || "Campaign"} received ${selected.length} lead${selected.length === 1 ? "" : "s"}.`,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Attach failed.";
      setErrorMessage(message);
      showToast({ tone: "error", title: "Lead attach failed", description: message });
    }
  }

  async function toggleLead(lead: Lead, field: "replied" | "ignored") {
    const validated = validateLeadUpdateInput({ ...lead, [field]: !lead[field] });
    if (!validated.ok) {
      const message = validated.errors.join(" ");
      setErrorMessage(message);
      showToast({ tone: "error", title: "Lead update failed", description: message });
      return;
    }
    try {
      await fetchJson(`/leads/${lead.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated.data),
      });
      await loadLeads(filters);
      showToast({ tone: "success", title: "Lead updated", description: `${humanName(lead)} was updated.` });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Lead update failed.";
      setErrorMessage(message);
      showToast({ tone: "error", title: "Lead update failed", description: message });
    }
  }

  async function removeLead(id: number) {
    try {
      const lead = leads.find((item) => item.id === id);
      await fetchJson(`/leads/${id}`, { method: "DELETE" });
      await loadLeads(filters);
      setPendingDeleteLead(null);
      showToast({ tone: "success", title: "Lead deleted", description: `${lead ? humanName(lead) : `Lead ${id}`} was removed.` });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Lead deletion failed.";
      setErrorMessage(message);
      showToast({ tone: "error", title: "Lead deletion failed", description: message });
    }
  }

  async function saveSearch() {
    try {
      const payload = await fetchJson<{ search: StoredSearch }>("/leads/searches/saved", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: saveName,
          query: filters.query,
          company: filters.company,
          title: filters.title,
          platform: filters.platform,
          location: filters.location,
          industry: filters.industry,
          intent: filters.intent,
          source_filename: filters.sourceFilename,
          recent_import: filters.recentImportOnly,
        }),
      });
      setSaveName("");
      const savedPayload = await fetchJson<{ searches: StoredSearch[] }>("/leads/searches/saved");
      setSavedSearches(savedPayload.searches);
      showToast({ tone: "success", title: "Search saved", description: `${payload.search.name || "Search"} is ready to reuse.` });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Save search failed.";
      setErrorMessage(message);
      showToast({ tone: "error", title: "Save search failed", description: message });
    }
  }

  async function deleteSavedSearch(id: number) {
    try {
      await fetchJson(`/leads/searches/saved/${id}`, { method: "DELETE" });
      const savedPayload = await fetchJson<{ searches: StoredSearch[] }>("/leads/searches/saved");
      setSavedSearches(savedPayload.searches);
      setPendingDeleteSearch(null);
      showToast({ tone: "success", title: "Saved search removed" });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Delete saved search failed.";
      setErrorMessage(message);
      showToast({ tone: "error", title: "Delete saved search failed", description: message });
    }
  }

  async function exportResults() {
    try {
      const token = getStoredToken();
      const query = filtersToQuery(filters).toString();
      const response = await fetch(apiUrl(query ? `/leads/export?${query}` : "/leads/export"), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        throw new Error(payload?.error || "Export failed");
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "lead-search-results.csv";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(url);
      showToast({ tone: "success", title: "Results exported", description: "CSV download started." });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Export failed.";
      setErrorMessage(message);
      showToast({ tone: "error", title: "Export failed", description: message });
    }
  }

  function applyStoredSearch(search: StoredSearch) {
    const nextFilters = hydrateFilters(search.filters);
    setFilters(nextFilters);
    runSearch(nextFilters, "Stored search applied");
  }

  async function runAiForLead() {
    if (!focusLead) return;
    setAiBusy(true);
    try {
      const [openersPayload, intentPayload, leadScorePayload, reengagePayload] = await Promise.all([
        fetchJson<{ suggestion: { items: string[] } }>("/ai/openers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lead: focusLead, context: { platform: focusLead.platform || "linkedin" } }),
        }),
        fetchJson<{ suggestion: { score: number; rationale: string[] } }>("/ai/intent-score", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lead: focusLead }),
        }),
        fetchJson<{ suggestion: { score: number; rationale: string[] } }>("/ai/lead-score-suggestions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lead: focusLead }),
        }),
        fetchJson<{ suggestion: { suggestion: string; example: string } }>("/ai/reengagement", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lead: focusLead }),
        }),
      ]);
      setAiData({
        openers: openersPayload.suggestion.items || [],
        intentScore: intentPayload.suggestion,
        leadScore: leadScorePayload.suggestion,
        reengagement: reengagePayload.suggestion,
        replyLabel: aiData.replyLabel,
      });
      showToast({ tone: "success", title: "AI suggestions ready", description: `Loaded safe suggestions for ${humanName(focusLead)}.` });
    } catch (error) {
      const message = error instanceof Error ? error.message : "AI suggestions failed.";
      setErrorMessage(message);
      showToast({ tone: "error", title: "AI suggestions failed", description: message });
    } finally {
      setAiBusy(false);
    }
  }

  async function classifyReplyDraft() {
    try {
      const payload = await fetchJson<{ suggestion: { label: string } }>("/ai/reply-classify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: replyDraft }),
      });
      setAiData((current) => ({ ...current, replyLabel: payload.suggestion.label }));
      showToast({ tone: "info", title: "Reply classified", description: `Classification: ${payload.suggestion.label}.` });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Reply classification failed.";
      setErrorMessage(message);
      showToast({ tone: "error", title: "Reply classification failed", description: message });
    }
  }

  const uniqueSourceFilenames = useMemo(
    () =>
      history
        .map((item) => item.filename)
        .filter((filename, index, values): filename is string => Boolean(filename) && values.indexOf(filename) === index),
    [history],
  );

  return (
    <AppShell title="Leads" subtitle="Recruitin-style boolean search with backend filtering, saved searches, recent searches, and CSV export.">
      {errorMessage ? <div className="mb-4 rounded-3xl border border-rose-200 bg-rose-50 p-4 text-rose-700">{errorMessage}</div> : null}

      {loading ? <PageSkeleton cards={3} /> : null}
      {!loading ? <div className="mb-6 grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
              <Search className="h-5 w-5" />
            </div>
            <div>
              <p className="text-lg font-black text-slate-900">Boolean Search</p>
              <p className="text-sm text-slate-600">Supports `AND`, `OR`, `NOT`, quoted phrases, and parentheses.</p>
            </div>
          </div>

          <div className="mt-5 grid gap-4">
            <textarea
              className="min-h-28 rounded-2xl border border-slate-200 px-4 py-3 text-sm"
              value={filters.query}
              onChange={(event) => setFilters((current) => ({ ...current, query: event.target.value }))}
              placeholder='Example: ("founder" OR "head of growth") AND SaaS NOT agency'
            />
            <div className="grid gap-3 md:grid-cols-3">
              <input className="rounded-2xl border border-slate-200 px-4 py-3 text-sm" placeholder="Company" value={filters.company} onChange={(e) => setFilters((current) => ({ ...current, company: e.target.value }))} />
              <input className="rounded-2xl border border-slate-200 px-4 py-3 text-sm" placeholder="Title" value={filters.title} onChange={(e) => setFilters((current) => ({ ...current, title: e.target.value }))} />
              <input className="rounded-2xl border border-slate-200 px-4 py-3 text-sm" placeholder="Platform" value={filters.platform} onChange={(e) => setFilters((current) => ({ ...current, platform: e.target.value }))} />
              <input className="rounded-2xl border border-slate-200 px-4 py-3 text-sm" placeholder="Location" value={filters.location} onChange={(e) => setFilters((current) => ({ ...current, location: e.target.value }))} />
              <input className="rounded-2xl border border-slate-200 px-4 py-3 text-sm" placeholder="Industry" value={filters.industry} onChange={(e) => setFilters((current) => ({ ...current, industry: e.target.value }))} />
              <input className="rounded-2xl border border-slate-200 px-4 py-3 text-sm" placeholder="Intent" value={filters.intent} onChange={(e) => setFilters((current) => ({ ...current, intent: e.target.value }))} />
            </div>
            <div className="grid gap-3 md:grid-cols-[1fr_auto_auto_auto]">
              <select
                className="rounded-2xl border border-slate-200 px-4 py-3 text-sm"
                value={filters.sourceFilename}
                onChange={(event) =>
                  setFilters((current) => ({
                    ...current,
                    sourceFilename: event.target.value,
                    recentImportOnly: event.target.value ? false : current.recentImportOnly,
                  }))
                }
              >
                <option value="">All lead sources</option>
                {uniqueSourceFilenames.map((filename) => (
                  <option key={filename} value={filename}>
                    {filename}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setFilters((current) => ({ ...current, recentImportOnly: !current.recentImportOnly, sourceFilename: "" }))}
                className={`rounded-2xl border px-4 py-3 text-sm font-semibold ${filters.recentImportOnly ? "border-sky-300 bg-sky-50 text-sky-700" : "border-slate-300 text-slate-700"}`}
              >
                {filters.recentImportOnly ? "Recent import on" : "Recent import"}
              </button>
              <button type="button" onClick={() => runSearch()} className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white">
                Run Search
              </button>
              <button
                type="button"
                onClick={() => {
                  setFilters(EMPTY_FILTERS);
                  runSearch(EMPTY_FILTERS, "Search cleared");
                }}
                className="rounded-2xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700"
              >
                Clear
              </button>
            </div>
          </div>
        </section>

        <section className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-lg font-black text-slate-900">Search Actions</p>
          <div className="mt-4 grid gap-3">
            <div className="flex gap-3">
              <input
                className="flex-1 rounded-2xl border border-slate-200 px-4 py-3 text-sm"
                placeholder="Saved search name"
                value={saveName}
                onChange={(event) => setSaveName(event.target.value)}
              />
              <button type="button" onClick={saveSearch} className="inline-flex items-center gap-2 rounded-2xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700">
                <Save className="h-4 w-4" />
                Save
              </button>
            </div>
            <button type="button" onClick={exportResults} className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white">
              <Download className="h-4 w-4" />
              Export Results
            </button>
          </div>

          <div className="mt-5">
            <p className="text-sm font-semibold text-slate-700">Saved searches</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {savedSearches.map((search) => (
                <div key={search.id} className="flex items-center gap-2 rounded-full bg-slate-100 px-3 py-2 text-sm">
                  <button type="button" onClick={() => applyStoredSearch(search)} className="font-semibold text-slate-800">
                    {search.name}
                  </button>
                  <button type="button" onClick={() => setPendingDeleteSearch(search)} className="text-slate-500">
                    Remove
                  </button>
                </div>
              ))}
              {!savedSearches.length ? <p className="text-sm text-slate-500">No saved searches yet.</p> : null}
            </div>
          </div>

          <div className="mt-5">
            <p className="text-sm font-semibold text-slate-700">Recent searches</p>
            <div className="mt-3 space-y-2">
              {recentSearches.slice(0, 5).map((search) => (
                <button
                  key={search.id}
                  type="button"
                  onClick={() => applyStoredSearch(search)}
                  className="block w-full rounded-2xl bg-slate-50 px-4 py-3 text-left text-sm text-slate-700"
                >
                  <span className="font-semibold text-slate-900">{search.query_text || "Filtered search"}</span>
                  <span className="mt-1 block text-xs text-slate-500">
                    {new Date(search.executed_at || search.updated_at || Date.now()).toLocaleString()}
                  </span>
                </button>
              ))}
              {!recentSearches.length ? <p className="text-sm text-slate-500">Searches you run will appear here.</p> : null}
            </div>
          </div>
        </section>
      </div> : null}

      <div className="mb-6 rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-sm font-semibold text-slate-700">Attach selected leads</p>
        <div className="mt-3 flex flex-wrap gap-3">
          {campaigns.map((campaign) => (
            <button key={campaign.id} type="button" onClick={() => attach(campaign.id)} className="rounded-2xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">
              {campaign.name}
            </button>
          ))}
          {!campaigns.length ? <span className="text-sm text-slate-500">Create a campaign first.</span> : null}
        </div>
      </div>

      <div className="mb-6 rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-lg font-black text-slate-900">AI assistant layer</p>
            <p className="mt-1 text-sm text-slate-600">Suggestion-only assistance for the selected lead. Human approval remains required where configured.</p>
          </div>
          <button type="button" onClick={runAiForLead} disabled={!focusLead || aiBusy} className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">
            {aiBusy ? "Thinking…" : "Generate AI suggestions"}
          </button>
        </div>

        {focusLead ? (
          <div className="mt-5 grid gap-4 xl:grid-cols-2">
            <div className="space-y-4">
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-700">Focus lead</p>
                <p className="mt-2 font-semibold text-slate-900">{humanName(focusLead)}</p>
                <p className="mt-1 text-sm text-slate-600">{[focusLead.title, focusLead.company, focusLead.platform].filter(Boolean).join(" • ") || "No role metadata"}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-700">Smart openers</p>
                <div className="mt-3 space-y-2">
                  {aiData.openers.length ? aiData.openers.map((item) => <div key={item} className="rounded-xl bg-white p-3 text-sm text-slate-700">{item}</div>) : <p className="text-sm text-slate-500">No opener suggestions yet.</p>}
                </div>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-700">Re-engagement suggestion</p>
                {aiData.reengagement ? (
                  <>
                    <p className="mt-2 text-sm text-slate-700">{aiData.reengagement.suggestion}</p>
                    <p className="mt-2 rounded-xl bg-white p-3 text-sm text-slate-600">{aiData.reengagement.example}</p>
                  </>
                ) : <p className="mt-2 text-sm text-slate-500">No re-engagement suggestion yet.</p>}
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-700">Intent score</p>
                <p className="mt-2 text-3xl font-black text-slate-900">{aiData.intentScore?.score ?? "—"}</p>
                <div className="mt-2 space-y-1 text-sm text-slate-600">
                  {aiData.intentScore?.rationale?.map((item) => <p key={item}>{item}</p>)}
                </div>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-700">Lead score suggestion</p>
                <p className="mt-2 text-3xl font-black text-slate-900">{aiData.leadScore?.score ?? "—"}</p>
                <div className="mt-2 space-y-1 text-sm text-slate-600">
                  {aiData.leadScore?.rationale?.map((item) => <p key={item}>{item}</p>)}
                </div>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-700">Reply classification</p>
                <textarea className="mt-3 min-h-24 w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm" placeholder="Paste a reply to classify it safely." value={replyDraft} onChange={(event) => setReplyDraft(event.target.value)} />
                <div className="mt-3 flex items-center justify-between gap-3">
                  <button type="button" onClick={classifyReplyDraft} className="rounded-2xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700">
                    Classify reply
                  </button>
                  <p className="text-sm font-semibold text-slate-900">{aiData.replyLabel || "No classification yet"}</p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-500">No lead available for AI suggestions yet.</p>
        )}
      </div>

      {!loading ? <div className="grid gap-4">
        {leads.map((lead) => (
          <div key={lead.id} className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <label className="flex items-start gap-4">
                <input
                  type="checkbox"
                  checked={selected.includes(lead.id)}
                  onChange={() => setSelected((current) => (current.includes(lead.id) ? current.filter((item) => item !== lead.id) : [...current, lead.id]))}
                />
                <div>
                  <p className="font-semibold text-slate-900">{humanName(lead)}</p>
                  <p className="mt-1 text-sm text-slate-600">
                    {lead.title || "No title"} • {lead.company || "No company"} • {lead.campaign_name || "Unattached"}
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    {[lead.platform, lead.location, lead.industry, lead.intent].filter(Boolean).join(" • ") || "No search metadata"}
                  </p>
                  {lead.source_filename ? <p className="mt-1 text-xs text-slate-500">Imported from {lead.source_filename}</p> : null}
                </div>
              </label>
              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={() => toggleLead(lead, "replied")} className="rounded-2xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">
                  {lead.replied ? "Unmark replied" : "Mark replied"}
                </button>
                <button type="button" onClick={() => toggleLead(lead, "ignored")} className="rounded-2xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">
                  {lead.ignored ? "Unmark ignored" : "Mark ignored"}
                </button>
                <button type="button" onClick={() => setPendingDeleteLead(lead)} className="rounded-2xl border border-rose-300 px-4 py-2 text-sm font-semibold text-rose-700">
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
        {!leads.length ? <EmptyState title="No leads matched this search" description="Adjust the filters, run a broader boolean search, or import fresh rows to populate the lead workspace." /> : null}
      </div> : null}

      <div className="mt-8 rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-sm font-semibold text-slate-700">Unattached leads in current result set</p>
        <p className="mt-2 text-3xl font-black text-slate-900">{unattached.length}</p>
      </div>
      <ConfirmationModal
        open={Boolean(pendingDeleteLead)}
        title="Delete lead?"
        description={pendingDeleteLead ? `Delete ${humanName(pendingDeleteLead)} from the current workspace.` : ""}
        confirmLabel="Delete lead"
        tone="danger"
        onClose={() => setPendingDeleteLead(null)}
        onConfirm={() => {
          if (pendingDeleteLead) {
            removeLead(pendingDeleteLead.id);
          }
        }}
      />
      <ConfirmationModal
        open={Boolean(pendingDeleteSearch)}
        title="Delete saved search?"
        description={pendingDeleteSearch ? `Remove ${pendingDeleteSearch.name || "this saved search"} from your reusable search list.` : ""}
        confirmLabel="Delete saved search"
        tone="danger"
        onClose={() => setPendingDeleteSearch(null)}
        onConfirm={() => {
          if (pendingDeleteSearch) {
            deleteSavedSearch(pendingDeleteSearch.id);
          }
        }}
      />
    </AppShell>
  );
}
