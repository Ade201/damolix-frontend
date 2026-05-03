"use client";

import { useMemo, useState } from "react";
import { Bot, Sparkles, CheckCircle2, AlertCircle } from "lucide-react";

import AppShell from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";

import {
  Pill,
  ShellSection,
  SurfaceCard,
  ToolbarButton,
} from "@/components/ui/DamolixPrimitives";

import { fetchJson } from "@/lib/api";
import { getStoredSession } from "@/lib/auth";

import {
  getActionLabel,
  getPlatformMeta,
  listPlatforms,
} from "@/lib/platforms";

// eslint-disable-next-line @typescript-eslint/no-var-requires
import { validateCampaignInput } from "../../shared/contracts.js";

type Step = {
  step_order: number;
  action_type: string;
  platform: string;
  message: string;
  delay_value: number;
  use_ai_variation: boolean;
  use_intent_opener: boolean;
};

function createStep(order: number, platform = "linkedin"): Step {
  return {
    step_order: order,
    action_type: order === 1 ? "connect_request" : "follow_up",
    platform,
    message:
      order === 1
        ? "Hi {{firstName}}, would love to connect."
        : "Following up on my earlier message.",
    delay_value: order === 1 ? 0 : 90,
    use_ai_variation: order === 1,
    use_intent_opener: false,
  };
}

export default function CampaignBuilderPage() {
  const { showToast } = useToast();

  const platforms = useMemo(() => listPlatforms(), []);

  const session = useMemo(() => getStoredSession(), []);

  const defaultPlatform =
    session?.user.platform_preferences?.default_platform ||
    session?.user.preferred_channels?.[0] ||
    "linkedin";

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [platform, setPlatform] = useState(defaultPlatform);
  const [status, setStatus] = useState("draft");

  const [steps, setSteps] = useState<Step[]>([
    createStep(1, defaultPlatform),
  ]);

  const [saving, setSaving] = useState(false);

  const validationErrors = useMemo(() => {
    const validated = validateCampaignInput({
      name,
      description,
      status,
      platform,
      steps,
    });

    return validated.ok ? [] : validated.errors;
  }, [name, description, status, platform, steps]);

  function updateStep(index: number, patch: Partial<Step>) {
    setSteps((current) =>
      current.map((s, i) => (i === index ? { ...s, ...patch } : s))
    );
  }

  function changeCampaignPlatform(next: string) {
    const meta = getPlatformMeta(next);

    setPlatform(next);

    setSteps((current) =>
      current.map((step, index) => ({
        ...step,
        platform: next,
        action_type:
          meta.supportedActions[
            Math.min(index, meta.supportedActions.length - 1)
          ]?.key || step.action_type,
      }))
    );
  }

  async function handleSubmit() {
    const validated = validateCampaignInput({
      name,
      description,
      status,
      platform,
      steps,
    });

    if (!validated.ok) {
      showToast({
        tone: "error",
        title: "Campaign validation failed",
        description: validated.errors.join(" "),
      });
      return;
    }

    setSaving(true);

    try {
      await fetchJson("/campaigns/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated.data),
      });

      showToast({
        tone: "success",
        title: "Campaign created",
        description:
          "Your sequence is ready. You can activate it anytime.",
      });

      setName("");
      setDescription("");
      setStatus("draft");

      setSteps([createStep(1, platform)]);
    } catch (err) {
      showToast({
        tone: "error",
        title: "Campaign save failed",
        description:
          err instanceof Error
            ? err.message
            : "Unexpected error occurred",
      });
    } finally {
      setSaving(false);
    }
  }

  const readinessChecks = [
    {
      label: "Campaign name",
      ok: Boolean(name),
    },
    {
      label: "Sequence steps",
      ok: steps.length > 0,
    },
    {
      label: "Platform selected",
      ok: Boolean(platform),
    },
  ];

  const readyToLaunch = readinessChecks.every((c) => c.ok);

  return (
    <AppShell
      title="Campaign Builder"
      subtitle="Design a structured outreach sequence with platform-aware timing and messaging."
      actions={
        <ToolbarButton
          type="button"
          onClick={handleSubmit}
          disabled={saving}
        >
          {saving ? "Saving…" : "Create campaign"}
        </ToolbarButton>
      }
    >
      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        {/* MAIN BUILDER */}

        <SurfaceCard className="p-6">
          <ShellSection
            eyebrow="Campaign setup"
            title="Sequence configuration"
            description="Define audience motion, timing, and messaging across steps."
            actions={
              <Pill tone="dark">
                {steps.length} step{steps.length > 1 && "s"}
              </Pill>
            }
          />

          <div className="grid gap-4">
            <input
              placeholder="Campaign name"
              className="rounded-xl border px-4 py-3"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />

            <textarea
              placeholder="Describe campaign objective (optional)"
              className="rounded-xl border px-4 py-3"
              value={description}
              onChange={(e) =>
                setDescription(e.target.value)
              }
            />

            <select
              value={platform}
              onChange={(e) =>
                changeCampaignPlatform(e.target.value)
              }
              className="rounded-xl border px-4 py-3"
            >
              {platforms.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          {/* STEPS */}

          <div className="mt-6 space-y-4">
            {steps.map((step, index) => (
              <div
                key={index}
                className="rounded-xl border bg-white p-4"
              >
                <div className="flex justify-between">
                  <strong>Step {index + 1}</strong>

                  {steps.length > 1 && (
                    <button
                      onClick={() =>
                        setSteps((s) =>
                          s.filter((_, i) => i !== index)
                        )
                      }
                      className="text-rose-600 text-sm"
                    >
                      Remove
                    </button>
                  )}
                </div>

                <textarea
                  className="mt-3 w-full rounded-lg border px-3 py-2"
                  value={step.message}
                  onChange={(e) =>
                    updateStep(index, {
                      message: e.target.value,
                    })
                  }
                />

                <div className="mt-2 text-xs text-slate-500">
                  {getPlatformMeta(step.platform).label}
                  {" • "}
                  {getActionLabel(
                    step.platform,
                    step.action_type
                  )}
                </div>
              </div>
            ))}
          </div>

          <ToolbarButton
            tone="secondary"
            className="mt-4"
            onClick={() =>
              setSteps((s) => [
                ...s,
                createStep(s.length + 1, platform),
              ])
            }
          >
            Add step
          </ToolbarButton>
        </SurfaceCard>

        {/* RIGHT PANEL */}

        <div className="space-y-6">
          {/* READINESS */}

          <SurfaceCard className="p-6">
            <div className="flex items-center gap-2">
              <Bot size={18} />
              <h2 className="font-semibold">
                Launch readiness
              </h2>
            </div>

            <div className="mt-4 space-y-2">
              {readinessChecks.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-2 text-sm"
                >
                  {item.ok ? (
                    <CheckCircle2
                      size={16}
                      className="text-emerald-600"
                    />
                  ) : (
                    <AlertCircle
                      size={16}
                      className="text-amber-500"
                    />
                  )}

                  {item.label}
                </div>
              ))}
            </div>

            <div className="mt-4 text-sm">
              {readyToLaunch ? (
                <div className="flex items-center gap-2 text-sky-600">
                  <Sparkles size={14} />
                  Ready to launch once saved
                </div>
              ) : (
                "Complete required fields to activate campaign"
              )}
            </div>
          </SurfaceCard>
        </div>
      </div>
    </AppShell>
  );
}