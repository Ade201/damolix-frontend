"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import { fetchJson } from "@/lib/api";
import { ToolbarButton, SurfaceCard } from "@/components/ui/DamolixPrimitives";
import { useToast } from "@/components/ToastProvider";
import { Linkedin, Mail, MessageCircle } from "lucide-react";

type ChannelStatus = {
  linkedin_connected: boolean;
  whatsapp_connected: boolean;
  email_connected: boolean;
};

export default function ConnectChannelsPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [status, setStatus] = useState<ChannelStatus | null>(null);
  const [loading, setLoading] = useState(true);

  async function loadStatus() {
    try {
      const payload = await fetchJson<ChannelStatus>(
        "/integrations/status"
      );

      setStatus(payload);
    } catch (err) {
      showToast({
        tone: "error",
        title: "Failed to load integrations",
        description:
          err instanceof Error
            ? err.message
            : "Could not check integration status",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStatus();
  }, []);

  function continueNext() {
    router.push("/import");
  }

  if (loading || !status) {
    return (
      <AppShell title="Connect channels">
        <p className="text-slate-600">Loading integrations...</p>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Connect your outreach channels"
      subtitle="Connect at least one sending channel before launching campaigns."
    >
      <div className="grid gap-6 md:grid-cols-3">

        {/* LINKEDIN */}
        <SurfaceCard className="p-6">
          <div className="flex items-center gap-3">
            <Linkedin className="h-5 w-5" />
            <h2 className="font-semibold">LinkedIn</h2>
          </div>

          <p className="mt-2 text-sm text-slate-600">
            Send connection requests and outreach messages automatically.
          </p>

          <ToolbarButton
            className="mt-4"
            onClick={() =>
              (window.location.href =
                "/integrations/linkedin/connect")
            }
          >
            {status.linkedin_connected
              ? "Reconnect LinkedIn"
              : "Connect LinkedIn"}
          </ToolbarButton>
        </SurfaceCard>

        {/* WHATSAPP */}
        <SurfaceCard className="p-6">
          <div className="flex items-center gap-3">
            <MessageCircle className="h-5 w-5" />
            <h2 className="font-semibold">WhatsApp</h2>
          </div>

          <p className="mt-2 text-sm text-slate-600">
            Send outreach messages via WhatsApp automation.
          </p>

          <ToolbarButton
            className="mt-4"
            onClick={() =>
              (window.location.href =
                "/integrations/whatsapp/connect")
            }
          >
            {status.whatsapp_connected
              ? "Reconnect WhatsApp"
              : "Connect WhatsApp"}
          </ToolbarButton>
        </SurfaceCard>

        {/* EMAIL */}
        <SurfaceCard className="p-6">
          <div className="flex items-center gap-3">
            <Mail className="h-5 w-5" />
            <h2 className="font-semibold">Email SMTP</h2>
          </div>

          <p className="mt-2 text-sm text-slate-600">
            Connect your sending inbox for cold outreach campaigns.
          </p>

          <ToolbarButton
            className="mt-4"
            onClick={() =>
              router.push("/settings?tab=email")
            }
          >
            {status.email_connected
              ? "Reconnect Email"
              : "Connect Email"}
          </ToolbarButton>
        </SurfaceCard>
      </div>

      <div className="mt-8">
        <ToolbarButton onClick={continueNext}>
          Continue to Import Leads
        </ToolbarButton>
      </div>
    </AppShell>
  );
}