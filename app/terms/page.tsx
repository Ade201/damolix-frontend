import TrustPageLayout from "@/components/TrustPageLayout";
import { LEGAL_EMAIL, LEGAL_MAILTO } from "@/lib/company";

export default function TermsPage() {
  return (
    <TrustPageLayout
      title="Terms and Conditions"
      description="The contractual terms governing access to Damolix, including acceptable use, billing, workspace responsibility, and service operation."
    >
      <section>
        <h2 className="text-lg font-bold text-slate-950">Use of the service</h2>
        <p className="mt-2">
          Damolix is intended for lawful business use. Customers are responsible for the content they send, the sources they import, the channels they connect, and the operator behavior inside their workspaces.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-bold text-slate-950">Accounts and workspaces</h2>
        <p className="mt-2">
          Customers are responsible for credential security, workspace membership, role assignment, API key handling, and safe use of connected integrations, webhooks, and outbound messaging features.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-bold text-slate-950">Billing</h2>
        <p className="mt-2">
          Paid plans, trials, renewals, invoices, downgrades, and cancellations are governed by the active workspace subscription. Failure to maintain valid payment may result in downgrade, access restriction, or suspension according to plan terms.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-bold text-slate-950">Service changes</h2>
        <p className="mt-2">
          The platform may evolve over time, including changes to integrations, features, pricing, limits, and dependencies on external providers. Continued use after updates constitutes acceptance of the revised terms.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-bold text-slate-950">Contact</h2>
        <p className="mt-2">
          Legal questions can be sent to{" "}
          <a href={LEGAL_MAILTO} className="font-semibold text-slate-950 underline decoration-slate-300 underline-offset-4">
            {LEGAL_EMAIL}
          </a>.
        </p>
      </section>
    </TrustPageLayout>
  );
}
