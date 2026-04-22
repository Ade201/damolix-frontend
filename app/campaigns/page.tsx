"use client";

import { useMemo, useState } from "react";
import { Bot, Sparkles } from "lucide-react";
import AppShell from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import { Pill, ShellSection, SurfaceCard, ToolbarButton } from "@/components/ui/DamolixPrimitives";
import { fetchJson } from "@/lib/api";
import { getStoredSession } from "@/lib/auth";
import { getActionLabel, getPlatformMeta, listPlatforms } from "@/lib/platforms";
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { validateCampaignInput } = require("../../../shared/contracts.js");

type Step = {
  step_order: number;
  action_type: string;
  platform: string;
  message: string;
  delay_value: number;
  use_ai_variation: boolean;
  use_intent_opener: boolean;
  include_connection_note: boolean;
  connection_note: string;
};

function createStep(order: number, platform = "linkedin"): Step {
  return {
    step_order: order,
    action_type: order === 1 ? "connect_request" : "follow_up",
    platform,
    message: order === 1 ? "Hi {{firstName}}, would love to connect." : "Following up on my earlier message.",
    delay_value: order === 1 ? 0 : 90,
    use_ai_variation: order === 1,
    use_intent_opener: false,
    include_connection_note: false,
    connection_note: "",
  };
}

export default function CampaignBuilderPage() {
  const { showToast } = useToast();
  const platforms = useMemo(() => listPlatforms(), []);
  const session = useMemo(() => getStoredSession(), []);
  const defaultPlatform = session?.user.platform_preferences?.default_platform
    || session?.user.preferred_channels?.[0]
    || "linkedin";
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [platform, setPlatform] = useState(defaultPlatform);
  const [status, setStatus] = useState("draft");
  const [steps, setSteps] = useState<Step[]>([createStep(1, defaultPlatform)]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [variantResults, setVariantResults] = useState<string[]>([]);
  const [campaignSuggestions, setCampaignSuggestions] = useState<Array<{ title: string; summary: string; platform: string }>>([]);
  const [toneSuggestion, setToneSuggestion] = useState<string>("");
  const [mergePreview, setMergePreview] = useState<string>("");
  const [aiBusy, setAiBusy] = useState(false);

  const validationErrors = useMemo(() => {
    const validated = validateCampaignInput({ name, description, status, platform, steps });
    return validated.ok ? [] : validated.errors;
  }, [description, name, platform, status, steps]);

  function updateStep(index: number, patch: Partial<Step>) {
    setSteps((current) =>
      current.map((step, currentIndex) => (currentIndex === index ? { ...step, ...patch } : step)),
    );
  }

  async function handleSubmit() {
    const validated = validateCampaignInput({ name, description, status, platform, steps });
    if (!validated.ok) {
      const message = validated.errors.join(" ");
      setErrorMessage(message);
      showToast({ tone: "error", title: "Campaign validation failed", description: message });
      return;
    }

    setSaving(true);
    setErrorMessage(null);
    try {
      await fetchJson("/campaigns/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated.data),
      });
      setName("");
      setDescription("");
      setPlatform(defaultPlatform);
      setStatus("draft");
      setSteps([createStep(1, defaultPlatform)]);
      showToast({ tone: "success", title: "Campaign created", description: "The backend saved the campaign and steps successfully." });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Campaign save failed.";
      setErrorMessage(message);
      showToast({ tone: "error", title: "Campaign save failed", description: message });
    } finally {
      setSaving(false);
    }
  }

  async function generateAiAssist() {
    setAiBusy(true);
    try {
      const [variantPayload, campaignPayload, tonePayload] = await Promise.all([
        fetchJson<{ suggestion: { items: string[] } }>("/ai/variants", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: steps[0]?.message || "",
            context: { platform: steps[0]?.platform || platform },
            lead: {},
          }),
        }),
        fetchJson<{ suggestion: { items: Array<{ title: string; summary: string; platform: string }> } }>("/ai/campaign-suggestions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lead: { platform: steps[0]?.platform || platform, title: "Target buyer", intent: "medium" },
          }),
        }),
        fetchJson<{ suggestion: { tone: string } }>("/ai/platform-tone", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ platform: steps[0]?.platform || platform }),
        }),
      ]);
      const mergePayload = await fetchJson<{ suggestion: { merged: string } }>("/ai/merge-preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          template: steps[0]?.message || "",
          lead: { first_name: "Avery", company: "Northwind", title: "Founder", location: "Austin" },
        }),
      });
      setVariantResults(variantPayload.suggestion.items || []);
      setCampaignSuggestions(campaignPayload.suggestion.items || []);
      setToneSuggestion(tonePayload.suggestion.tone || "");
      setMergePreview(mergePayload.suggestion.merged || "");
      showToast({ tone: "success", title: "AI suggestions ready", description: "Variants and campaign guidance loaded with fallback safety." });
    } catch (error) {
      const message = error instanceof Error ? error.message : "AI suggestions failed.";
      setErrorMessage(message);
      showToast({ tone: "error", title: "AI suggestions failed", description: message });
    } finally {
      setAiBusy(false);
    }
  }

  function changeCampaignPlatform(nextPlatform: string) {
    setPlatform(nextPlatform);
    const platformMeta = getPlatformMeta(nextPlatform);
    setSteps((current) =>
      current.map((step, index) => ({
        ...step,
        platform: nextPlatform,
        action_type: platformMeta.supportedActions[index > 0 ? Math.min(index, platformMeta.supportedActions.length - 1) : 0]?.key || step.action_type,
      })),
    );
  }

  return (
    <AppShell
      title="Campaign Builder"
      subtitle="Create campaigns against the shared backend contract. The backend owns sequencing, persistence, and status transitions."
      actions={<ToolbarButton type="button" onClick={handleSubmit} disabled={saving}>{saving ? "Saving..." : "Create campaign"}</ToolbarButton>}
    >
      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <SurfaceCard className="p-6">
          <ShellSection
            eyebrow="Builder"
            title="Compose a premium outbound sequence"
            description="Define platform, lifecycle, delays, and copy in one clean workspace."
            actions={<Pill tone="dark">{steps.length} step{steps.length === 1 ? "" : "s"}</Pill>}
          />
          <div className="grid gap-4">
            <label className="grid gap-2">
              <span className="text-sm font-semibold text-slate-700">Campaign name</span>
              <input className="rounded-[1.15rem] border border-slate-200/80 bg-white/90 px-4 py-3" value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="grid gap-2">
              <span className="text-sm font-semibold text-slate-700">Description</span>
              <textarea className="min-h-28 rounded-[1.15rem] border border-slate-200/80 bg-white/90 px-4 py-3" value={description} onChange={(e) => setDescription(e.target.value)} />
            </label>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="grid gap-2">
                <span className="text-sm font-semibold text-slate-700">Initial status</span>
                <select className="rounded-[1.15rem] border border-slate-200/80 bg-white/90 px-4 py-3" value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="draft">Draft</option>
                  <option value="active">Active</option>
                  <option value="paused">Paused</option>
                </select>
              </label>
              <label className="grid gap-2">
                <span className="text-sm font-semibold text-slate-700">Primary platform</span>
                <select className="rounded-[1.15rem] border border-slate-200/80 bg-white/90 px-4 py-3" value={platform} onChange={(e) => changeCampaignPlatform(e.target.value)}>
                  {platforms.map((item) => (
                    <option key={item.key} value={item.key}>{item.label}</option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="mt-8 space-y-4">
            {steps.map((step, index) => (
              <div key={index} className="rounded-[1.5rem] border border-slate-200/80 bg-white/85 p-5 shadow-[0_24px_60px_-42px_rgba(15,23,42,0.3)]">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-black text-slate-900">Step {index + 1}</h2>
                  <button
                    type="button"
                    onClick={() => setSteps((current) => current.filter((_, currentIndex) => currentIndex !== index))}
                    className="text-sm font-semibold text-rose-600"
                    disabled={steps.length === 1}
                  >
                    Remove
                  </button>
                </div>

                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <label className="grid gap-2">
                    <span className="text-sm font-semibold text-slate-700">Action type</span>
                    <select className="rounded-[1.1rem] border border-slate-200/80 bg-white/90 px-4 py-3" value={step.action_type} onChange={(e) => updateStep(index, { action_type: e.target.value })}>
                      {getPlatformMeta(step.platform).supportedActions.map((action) => (
                        <option key={action.key} value={action.key}>{action.label}</option>
                      ))}
                    </select>
                  </label>
                  <label className="grid gap-2">
                    <span className="text-sm font-semibold text-slate-700">Step platform</span>
                    <select className="rounded-[1.1rem] border border-slate-200/80 bg-white/90 px-4 py-3" value={step.platform} onChange={(e) => updateStep(index, { platform: e.target.value, action_type: getPlatformMeta(e.target.value).supportedActions[0]?.key || step.action_type })}>
                      {platforms.map((item) => (
                        <option key={item.key} value={item.key}>{item.label}</option>
                      ))}
                    </select>
                  </label>
                  <label className="grid gap-2">
                    <span className="text-sm font-semibold text-slate-700">Delay (minutes)</span>
                    <input
                      type="number"
                      className="rounded-[1.1rem] border border-slate-200/80 bg-white/90 px-4 py-3"
                      value={step.delay_value}
                      onChange={(e) => updateStep(index, { delay_value: Number(e.target.value) })}
                    />
                  </label>
                </div>

                <label className="mt-4 grid gap-2">
                  <span className="text-sm font-semibold text-slate-700">Message</span>
                  <textarea className="min-h-28 rounded-[1.1rem] border border-slate-200/80 bg-white/90 px-4 py-3" value={step.message} onChange={(e) => updateStep(index, { message: e.target.value })} />
                </label>

                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  <label className="flex items-center justify-between rounded-[1.1rem] border border-slate-200/70 bg-white/90 px-4 py-3 text-sm text-slate-700">
                    <span>AI variant generation</span>
                    <input type="checkbox" checked={step.use_ai_variation} onChange={(e) => updateStep(index, { use_ai_variation: e.target.checked })} />
                  </label>
                  <label className="flex items-center justify-between rounded-[1.1rem] border border-slate-200/70 bg-white/90 px-4 py-3 text-sm text-slate-700">
                    <span>Intent-based opener</span>
                    <input type="checkbox" checked={step.use_intent_opener} onChange={(e) => updateStep(index, { use_intent_opener: e.target.checked })} />
                  </label>
                </div>
                <p className="mt-3 text-xs uppercase tracking-[0.18em] text-slate-500">
                  {getPlatformMeta(step.platform).label} · {getActionLabel(step.platform, step.action_type)}
                </p>
              </div>
            ))}
          </div>

          <ToolbarButton
            type="button"
            tone="secondary"
            onClick={() => setSteps((current) => [...current, createStep(current.length + 1, platform)])}
            className="mt-5"
          >
            Add step
          </ToolbarButton>
        </SurfaceCard>

        <div className="space-y-6">
          <SurfaceCard className="p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-slate-900">AI assistant</h2>
                <p className="mt-2 text-sm text-slate-600">Suggestion-only help for variants, tone, and campaign direction. No auto-send behavior.</p>
              </div>
              <ToolbarButton type="button" onClick={generateAiAssist} disabled={aiBusy}>
                {aiBusy ? "Thinking..." : "Generate AI help"}
              </ToolbarButton>
            </div>

            <div className="mt-5 rounded-[1.4rem] border border-slate-200/70 bg-white/80 p-4">
              <p className="text-sm font-semibold text-slate-700">Platform tone</p>
              <p className="mt-2 text-sm text-slate-600">{toneSuggestion || "Run AI assist to get a platform-specific tone suggestion."}</p>
            </div>

            <div className="mt-5">
              <p className="mb-3 text-sm font-semibold text-slate-700">Message variants</p>
              <div className="space-y-3">
                {variantResults.length ? variantResults.map((item) => (
                  <div key={item} className="rounded-[1.4rem] border border-slate-200/70 bg-white/80 p-4 text-sm text-slate-700">{item}</div>
                )) : <p className="text-sm text-slate-500">No variants yet.</p>}
              </div>
            </div>

            <div className="mt-5">
              <p className="mb-3 text-sm font-semibold text-slate-700">Merge tag preview</p>
              <div className="rounded-[1.4rem] border border-slate-200/70 bg-white/80 p-4 text-sm text-slate-700">
                <p className="font-semibold text-slate-900">Supported tags</p>
                <p className="mt-2 text-slate-600">{`{{firstName}}, {{lastName}}, {{company}}, {{title}}, {{role}}, {{location}}, {{industry}}, {{email}}`}</p>
                <p className="mt-4 font-semibold text-slate-900">Preview</p>
                <p className="mt-2 text-slate-600">{mergePreview || "Run AI assist to preview the first step with merge tags applied."}</p>
              </div>
            </div>

            <div className="mt-5">
              <p className="mb-3 text-sm font-semibold text-slate-700">Campaign suggestions</p>
              <div className="space-y-3">
                {campaignSuggestions.length ? campaignSuggestions.map((item) => (
                  <div key={item.title} className="rounded-[1.4rem] border border-slate-200/70 bg-white/80 p-4">
                    <p className="font-semibold text-slate-900">{item.title}</p>
                    <p className="mt-1 text-sm text-slate-600">{item.summary}</p>
                  </div>
                )) : <p className="text-sm text-slate-500">No campaign suggestions yet.</p>}
              </div>
            </div>
          </SurfaceCard>

          <SurfaceCard className="p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-black text-slate-900">Launch Readiness</h2>
                <p className="mt-1 text-sm text-slate-600">Damolix validates the campaign contract before the API accepts it, without surfacing raw payload dumps to operators.</p>
              </div>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-[1.4rem] border border-slate-200/70 bg-white/85 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Campaign structure</p>
                <p className="mt-2 text-sm text-slate-700">{steps.length} step{steps.length === 1 ? "" : "s"} configured on {platforms.find((item) => item.key === platform)?.label || platform}.</p>
              </div>
              <div className="rounded-[1.4rem] border border-slate-200/70 bg-white/85 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Current status</p>
                <p className="mt-2 text-sm text-slate-700">{status === "draft" ? "Draft and safe to refine." : status === "active" ? "Ready to launch once saved." : "Paused for review."}</p>
              </div>
            </div>
            {validationErrors.length ? (
              <div className="mt-5 rounded-[1.4rem] border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                {validationErrors.join(" ")}
              </div>
            ) : null}
            {errorMessage ? (
              <div className="mt-5 rounded-[1.4rem] border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{errorMessage}</div>
            ) : null}
            {!validationErrors.length && !errorMessage ? (
              <div className="mt-5 flex items-center gap-2 text-sm text-slate-600">
                <Sparkles className="h-4 w-4 text-sky-600" />
                Ready to submit once your sequence matches the target motion.
              </div>
            ) : null}
          </SurfaceCard>
        </div>
      </div>
    </AppShell>
  );
}
