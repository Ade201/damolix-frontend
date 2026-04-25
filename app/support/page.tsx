import TrustPageLayout from "@/components/TrustPageLayout";
import { LEGAL_EMAIL, LEGAL_MAILTO, SUPPORT_EMAIL, SUPPORT_MAILTO, SYSTEM_EMAIL } from "@/lib/company";

export default function SupportPage() {
  return (
    <TrustPageLayout
      eyebrow="Support"
      title="Help and Support"
      description="How to get help with onboarding, billing, integrations, webhook diagnostics, workspace access, and production issues in Damolix."
    >
      <section>
        <h2 className="text-lg font-bold text-slate-950">Getting help</h2>
        <p className="mt-2">
          Need help with your Damolix account, onboarding, billing, or access? Email{" "}
          <a href={SUPPORT_MAILTO} className="font-semibold text-slate-950 underline decoration-slate-300 underline-offset-4">
            {SUPPORT_EMAIL}
          </a>{" "}
          and our team will respond.
        </p>
        <p className="mt-3 text-sm text-slate-600">
          System notifications are sent from <span className="font-semibold text-slate-900">{SYSTEM_EMAIL}</span>.
          Please contact support instead of replying to automated messages.
        </p>
        <p className="mt-3">
          For product support, billing questions, workspace access issues, or troubleshooting connected integrations, email{" "}
          <a href={SUPPORT_MAILTO} className="font-semibold text-slate-950 underline decoration-slate-300 underline-offset-4">
            {SUPPORT_EMAIL}
          </a>.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-bold text-slate-950">Recommended diagnostics</h2>
        <p className="mt-2">
          Include your workspace name, affected platform, request time, and any relevant webhook or connection status from the integrations and diagnostics pages to speed up support triage.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-bold text-slate-950">Self-service areas</h2>
        <p className="mt-2">
          Damolix exposes settings, API keys, audit logs, integrations, billing controls, export tools, and webhook diagnostics directly in-product for faster issue isolation and operational support.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-bold text-slate-950">Security and legal contact</h2>
        <p className="mt-2">
          Security and legal matters should be sent to{" "}
          <a href={LEGAL_MAILTO} className="font-semibold text-slate-950 underline decoration-slate-300 underline-offset-4">
            {LEGAL_EMAIL}
          </a>.
        </p>
      </section>
    </TrustPageLayout>
  );
}
