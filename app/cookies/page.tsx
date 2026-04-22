import TrustPageLayout from "@/components/TrustPageLayout";

export default function CookiesPage() {
  return (
    <TrustPageLayout
      eyebrow="Trust"
      title="Cookie Policy"
      description="How Damolix uses cookies and similar storage for authentication, preferences, security, and product operation."
    >
      <section>
        <h2 className="text-lg font-bold text-slate-950">Essential cookies</h2>
        <p className="mt-2">
          Damolix uses essential cookies and local storage to keep users signed in, preserve active workspace context, and maintain secure session handling.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-bold text-slate-950">Preference storage</h2>
        <p className="mt-2">
          Client-side storage is used for interface preferences such as theme, density, and session bootstrap state so the application can render consistently between visits.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-bold text-slate-950">Operational and security usage</h2>
        <p className="mt-2">
          Storage may also support fraud prevention, rate limiting, account recovery flows, and auditability of security-sensitive events.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-bold text-slate-950">Managing cookies</h2>
        <p className="mt-2">
          You can manage cookies and local storage in your browser settings. Disabling essential storage may prevent login, workspace switching, or other core Damolix functionality from working correctly.
        </p>
      </section>
    </TrustPageLayout>
  );
}
