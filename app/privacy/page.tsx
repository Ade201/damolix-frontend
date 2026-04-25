import TrustPageLayout from "@/components/TrustPageLayout";
import { LEGAL_EMAIL, LEGAL_MAILTO } from "@/lib/company";

export default function PrivacyPage() {
  return (
    <TrustPageLayout
      title="Privacy Policy"
      description="How Damolix collects, uses, stores, and protects account, workspace, billing, campaign, and integration data."
    >
      <section>
        <h2 className="text-lg font-bold text-slate-950">Information we process</h2>
        <p className="mt-2">
          Damolix processes account details, workspace configuration, campaign data, lead records, webhook events, activity logs, billing records, and operational metadata required to provide the service.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-bold text-slate-950">How data is used</h2>
        <p className="mt-2">
          Data is used to authenticate users, operate workspaces, enforce permissions and plan limits, support billing, provide analytics, and process configured channel integrations and webhook traffic.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-bold text-slate-950">Third-party services</h2>
        <p className="mt-2">
          Depending on configuration, the platform may interact with external providers for authentication, email delivery, payments, communications, and social platform integrations. Their use is governed by their respective terms and privacy policies.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-bold text-slate-950">Retention and access</h2>
        <p className="mt-2">
          Workspace owners control operational data inside their workspace. Export tooling, audit logs, and role-based permissions are provided to support governance and access control.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-bold text-slate-950">Contact</h2>
        <p className="mt-2">
          For privacy-related questions, contact{" "}
          <a href={LEGAL_MAILTO} className="font-semibold text-slate-950 underline decoration-slate-300 underline-offset-4">
            {LEGAL_EMAIL}
          </a>.
        </p>
      </section>
    </TrustPageLayout>
  );
}
