"use client";

import { FormEvent, Suspense, useEffect, useMemo, useState } from "react";

import Link from "next/link";

import { useRouter, useSearchParams } from "next/navigation";

import {
  ArrowRight,
  CheckCircle2,
  Mail,
  Quote,
  ShieldCheck,
  Smartphone,
  Star,
} from "lucide-react";

import BrandLogo from "@/components/BrandLogo";

import CountrySelect from "@/components/CountrySelect";

import PhoneNumberField from "@/components/PhoneNumberField";

import {
  LEGAL_EMAIL,
  LEGAL_MAILTO,
  SUPPORT_EMAIL,
  SUPPORT_MAILTO,
} from "@/lib/company";

import { authPath, fetchAuthJson, urlFromBase } from "@/lib/api";

import {
  COUNTRY_OPTIONS,
  countryByCode,
  currencyForCountry,
  dialCodeForCountry,
} from "@/lib/geo";

import {
  getStoredSession,
  persistSession,
  resolvePostAuthPath,
  type AuthSession,
} from "@/lib/auth";

type AuthResponse = {
  success: boolean;

  token: string;

  dashboardPath: string;

  user: AuthSession["user"];

  workspaces?: AuthSession["workspaces"];

  currentWorkspace?: AuthSession["currentWorkspace"];

  message?: string;
};

type ProviderState = {
  available: boolean;

  reason: string | null;
};

type ProvidersPayload = {
  email?: ProviderState;

  google: ProviderState;

  linkedin: ProviderState;

  authApiBaseUrl?: string;

  verification: {
    email: ProviderState;

    sms: ProviderState;

    whatsapp: ProviderState;
  };

  recovery: {
    email: ProviderState;
  };
};

function normalizeProviders(payload: ProvidersPayload): ProvidersPayload {
  const email =
    payload.email ||
    payload.verification?.email ||
    payload.recovery?.email ||
    FALLBACK_PROVIDERS.verification.email;

  return {
    ...payload,

    email,

    verification: {
      ...payload.verification,

      email,

      sms: payload.verification?.sms || FALLBACK_PROVIDERS.verification.sms,

      whatsapp:
        payload.verification?.whatsapp ||
        FALLBACK_PROVIDERS.verification.whatsapp,
    },

    recovery: {
      ...payload.recovery,

      email,
    },
  };
}

const FALLBACK_PROVIDERS: ProvidersPayload = {
  google: {
    available: false,

    reason: "Google sign-in is not configured yet",
  },

  linkedin: {
    available: false,

    reason: "LinkedIn sign-in is not configured yet",
  },

  verification: {
    email: {
      available: true,

      reason: null,
    },

    sms: {
      available: false,

      reason: "SMS provider not configured",
    },

    whatsapp: {
      available: false,

      reason: "WhatsApp provider not configured",
    },
  },

  recovery: {
    email: {
      available: true,

      reason: null,
    },
  },
};

type VerifyMethod = "email" | "sms" | "whatsapp";

type Mode = "login" | "signup" | "verify" | "forgot" | "reset";

type AlertState = {
  tone: "idle" | "success" | "error";

  text: string;
};

const modeOptions: Array<{ value: Mode; label: string }> = [
  { value: "login", label: "Login" },

  { value: "signup", label: "Signup" },

  { value: "verify", label: "Verify" },

  { value: "forgot", label: "Forgot" },

  { value: "reset", label: "Reset" },
];

const trustPanels = [
  {
    icon: ShieldCheck,
    title: "Enterprise-grade security",
    body: "Your data is protected with modern security practices and reliable authentication you can trust.",
  },
  {
    icon: Smartphone,
    title: "Flexible sign-in options",
    body: "Sign in using email, phone, or your preferred method built for convenience across all devices.",
  },
  {
    icon: Mail,
    title: "Fast account recovery",
    body: "Regain access quickly with simple recovery options designed to keep you moving without friction.",
  },
];

const testimonials = [
  {
    quote:
      "Getting started was effortless. Our team signed in and got to work in minutes.",
    author: "Operations Lead",
    company: "Scaling SaaS team",
    rating: 5,
  },
  {
    quote:
      "The experience feels smooth and reliable. It just works every time.",
    author: "Product Manager",
    company: "Remote-first company",
    rating: 5,
  },
];
function GoogleLogo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.2 1.2-.9 2.2-1.9 2.9l3 2.3c1.8-1.6 2.8-4 2.8-6.8 0-.7-.1-1.5-.2-2.2H12Z"
      />

      <path
        fill="#34A853"
        d="M12 21c2.6 0 4.7-.8 6.2-2.3l-3-2.3c-.8.6-1.9 1-3.2 1-2.4 0-4.5-1.7-5.2-3.9l-3.1 2.4C5.2 18.9 8.3 21 12 21Z"
      />

      <path
        fill="#4A90E2"
        d="M6.8 13.5c-.2-.6-.3-1.1-.3-1.8s.1-1.2.3-1.8L3.7 7.5C3 8.9 2.6 10.4 2.6 12s.4 3.1 1.1 4.5l3.1-2.4Z"
      />

      <path
        fill="#FBBC05"
        d="M12 6.6c1.4 0 2.6.5 3.5 1.3l2.6-2.6C16.7 4 14.6 3 12 3 8.3 3 5.2 5.1 3.7 8.1l3.1 2.4C7.5 8.3 9.6 6.6 12 6.6Z"
      />
    </svg>
  );
}

function LinkedInLogo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <path
        fill="#0A66C2"
        d="M20.45 20.45h-3.56v-5.58c0-1.33-.03-3.04-1.86-3.04-1.86 0-2.14 1.45-2.14 2.95v5.67H9.33V9h3.42v1.56h.05c.48-.9 1.64-1.86 3.38-1.86 3.61 0 4.28 2.38 4.28 5.48v6.27ZM5.31 7.43a2.07 2.07 0 1 1 0-4.14 2.07 2.07 0 0 1 0 4.14ZM7.09 20.45H3.53V9h3.56v11.45Z"
      />
    </svg>
  );
}

function emptyAlert(): AlertState {
  return { tone: "idle", text: "" };
}

function isValidEmail(value: string) {
  return /\S+@\S+.\S+/.test(value);
}

function normalizePhoneNumber(value: string) {
  return value.replace(/[^\d]/g, "");
}

function AuthPageContent() {
  const router = useRouter();

  const searchParams = useSearchParams();

  const initialMode = (searchParams.get("mode") as Mode) || "login";

  const verificationToken = searchParams.get("token") || "";

  const inviteToken = searchParams.get("invite_token") || "";

  const [mode, setMode] = useState<Mode>(initialMode);

  const [busy, setBusy] = useState(false);

  const [alert, setAlert] = useState(emptyAlert());

  const [providers, setProviders] =
    useState<ProvidersPayload>(FALLBACK_PROVIDERS);

  const [providerError, setProviderError] = useState<string | null>(null);

  const [tokenVerifyState, setTokenVerifyState] = useState<
    "idle" | "pending" | "success" | "error"
  >("idle");

  const [pendingEmail, setPendingEmail] = useState("");

  const [sendingCode, setSendingCode] = useState(false);

  const [useSeparateBillingCountry, setUseSeparateBillingCountry] =
    useState(false);

  const [signupState, setSignupState] = useState({
    name: "",

    email: "",

    phone: "",

    phone_country_code: "+1",

    country: "US",

    billing_country: "US",

    password: "",

    accepted_terms: false,

    accepted_privacy: false,
  });

  const [loginState, setLoginState] = useState({ email: "", password: "" });

  const [verifyState, setVerifyState] = useState({
    method: "email" as VerifyMethod,

    email: "",

    code: "",

    phone: "",

    phone_country_code: "+1",

    country: "US",
  });

  const [forgotState, setForgotState] = useState({ email: "" });

  const [resetState, setResetState] = useState({
    token: searchParams.get("token") || "",
    password: "",
  });

  useEffect(() => {
    setMode(initialMode);

    setResetState((current) => ({
      ...current,
      token: searchParams.get("token") || current.token,
    }));
  }, [initialMode, searchParams]);

  useEffect(() => {
    const stored = getStoredSession();

    if (!stored) return;

    if (inviteToken) {
      router.replace(`/invite?token=${encodeURIComponent(inviteToken)}`);

      return;
    }

    router.replace(resolvePostAuthPath(stored));
  }, [inviteToken, router]);

  useEffect(() => {
    fetchAuthJson<ProvidersPayload>("/providers")
      .then((payload) => {
        setProviders(normalizeProviders(payload));

        setProviderError(null);
      })

      .catch(() => {
        setProviders(
          (current) => current || normalizeProviders(FALLBACK_PROVIDERS),
        );

        setProviderError("Auth provider status could not be loaded.");
      });
  }, []);

  useEffect(() => {
    if (
      mode !== "verify" ||
      !verificationToken ||
      tokenVerifyState === "pending" ||
      tokenVerifyState === "success"
    ) {
      return;
    }

    let cancelled = false;

    setTokenVerifyState("pending");

    setAlert(emptyAlert());

    fetchAuthJson<AuthResponse>("/verify-email", {
      method: "POST",

      headers: { "Content-Type": "application/json" },

      body: JSON.stringify({ token: verificationToken }),
    })
      .then((payload) => {
        if (cancelled) return;

        setTokenVerifyState("success");

        setLoginState((current) => ({
          ...current,

          email: payload.user?.email || current.email,
        }));

        setAlert({
          tone: "success",

          text: "Your Damolix account has been verified. You can now log in.",
        });

        router.replace("/auth?mode=login");

        setMode("login");
      })

      .catch((error) => {
        if (cancelled) return;

        setTokenVerifyState("error");

        setAlert({
          tone: "error",

          text:
            error instanceof Error
              ? error.message
              : "Verification link is invalid or expired.",
        });
      });

    return () => {
      cancelled = true;
    };
  }, [mode, router, tokenVerifyState, verificationToken]);

  useEffect(() => {
    if (!providers) return;

    if (providers.verification[verifyState.method]?.available) return;

    const nextAvailable = (["email", "sms", "whatsapp"] as VerifyMethod[]).find(
      (method) => providers.verification[method]?.available,
    );

    if (nextAvailable && nextAvailable !== verifyState.method) {
      setVerifyState((current) => ({ ...current, method: nextAvailable }));
    }
  }, [providers, verifyState.method]);

  function changeMode(nextMode: Mode, options: { clearAlert?: boolean } = {}) {
    setMode(nextMode);

    if (options.clearAlert !== false) {
      setAlert(emptyAlert());
    }

    router.replace(
      inviteToken
        ? `/auth?mode=${nextMode}&invite_token=${encodeURIComponent(inviteToken)}`
        : `/auth?mode=${nextMode}`,
    );
  }

  const title = useMemo(() => {
    switch (mode) {
      case "signup":
        return "Create your Damolix account";

      case "verify":
        return "Verify one contact method at a time";

      case "forgot":
        return "Send password reset instructions";

      case "reset":
        return "Choose a new password";

      default:
        return "Sign in to Damolix";
    }
  }, [mode]);

  const selectedBillingCountry = countryByCode(signupState.billing_country);

  const selectedVerifyCountry = countryByCode(verifyState.country);

  const selectedVerifyProvider = providers?.verification?.[verifyState.method];

  const verifyMethodOptions = [
    { value: "email" as VerifyMethod, label: "Email verification" },

    { value: "sms" as VerifyMethod, label: "SMS verification" },

    { value: "whatsapp" as VerifyMethod, label: "WhatsApp verification" },
  ];

  function handleAuthSuccess(payload: AuthResponse) {
    const session = {
      token: payload.token,

      user: payload.user,

      dashboardPath: payload.dashboardPath,

      workspaces: payload.workspaces || [],

      currentWorkspace: payload.currentWorkspace || null,
    };

    persistSession(session);

    router.push(
      inviteToken
        ? `/invite?token=${encodeURIComponent(inviteToken)}`
        : resolvePostAuthPath(session),
    );
  }

  async function runAction(action: () => Promise<void>) {
    setBusy(true);

    try {
      await action();
    } catch (error) {
      setAlert({
        tone: "error",

        text: error instanceof Error ? error.message : "The request failed.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function submitSignup(event: FormEvent) {
    event.preventDefault();

    setAlert(emptyAlert());

    if (!signupState.name.trim()) {
      setAlert({ tone: "error", text: "Full name is required." });

      return;
    }

    if (!isValidEmail(signupState.email)) {
      setAlert({ tone: "error", text: "Enter a valid email address." });

      return;
    }

    if (signupState.password.length < 8) {
      setAlert({
        tone: "error",
        text: "Password must be at least 8 characters.",
      });

      return;
    }

    if (!signupState.accepted_terms || !signupState.accepted_privacy) {
      setAlert({
        tone: "error",
        text: "Accept the terms and privacy policy to continue.",
      });

      return;
    }

    await runAction(async () => {
      const payload = await fetchAuthJson<AuthResponse>("/signup", {
        method: "POST",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify({
          ...signupState,

          billing_country: useSeparateBillingCountry
            ? signupState.billing_country
            : signupState.country,

          currency_preference: currencyForCountry(
            useSeparateBillingCountry
              ? signupState.billing_country
              : signupState.country,
          ),
        }),
      });

      setPendingEmail(signupState.email);

      setVerifyState({
        method: "email",

        email: signupState.email,

        code: "",

        phone: signupState.phone,

        phone_country_code: signupState.phone_country_code,

        country: signupState.country,
      });

      setAlert({
        tone: "success",

        text: "Signup created. Check your email for a verification link. If needed, you can still verify manually below.",
      });

      changeMode("verify", { clearAlert: false });
    });
  }

  async function requestVerificationCode() {
    const email = verifyState.email || pendingEmail || signupState.email;

    if (verifyState.method === "email" && !isValidEmail(email)) {
      setAlert({
        tone: "error",
        text: "Enter the email address for the account you want to verify.",
      });

      return;
    }

    if (verifyState.method !== "email" && !verifyState.phone.trim()) {
      setAlert({
        tone: "error",
        text: "Enter the phone or WhatsApp number for this verification request.",
      });

      return;
    }

    setSendingCode(true);

    setAlert(emptyAlert());

    try {
      const response = await fetchAuthJson<{ message: string }>(
        "/verification/request",
        {
          method: "POST",

          headers: { "Content-Type": "application/json" },

          body: JSON.stringify({
            method: verifyState.method,

            email,

            phone: verifyState.phone,

            phone_country_code: verifyState.phone_country_code,
          }),
        },
      );

      setAlert({ tone: "success", text: response.message });
    } catch (error) {
      setAlert({
        tone: "error",

        text:
          error instanceof Error
            ? error.message
            : "Verification request failed.",
      });
    } finally {
      setSendingCode(false);
    }
  }

  async function submitLogin(event: FormEvent) {
    event.preventDefault();

    setAlert(emptyAlert());

    if (!isValidEmail(loginState.email)) {
      setAlert({
        tone: "error",
        text: "Enter the email address for your account.",
      });

      return;
    }

    if (!loginState.password) {
      setAlert({ tone: "error", text: "Password is required." });

      return;
    }

    await runAction(async () => {
      const payload = await fetchAuthJson<AuthResponse>("/login", {
        method: "POST",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify(loginState),
      });

      handleAuthSuccess(payload);
    });
  }

  async function submitVerify(event: FormEvent) {
    event.preventDefault();

    setAlert(emptyAlert());

    const email = verifyState.email || pendingEmail;

    if (verifyState.method === "email" && !email) {
      setAlert({
        tone: "error",
        text: "Email is required for email verification.",
      });

      return;
    }

    if (verifyState.method !== "email" && !selectedVerifyProvider?.available) {
      setAlert({
        tone: "error",
        text:
          selectedVerifyProvider?.reason ||
          "That verification method is unavailable.",
      });

      return;
    }

    if (verifyState.method !== "email" && !verifyState.phone.trim()) {
      setAlert({
        tone: "error",
        text: `${verifyState.method === "sms" ? "SMS" : "WhatsApp"} number is required for the selected verification method.`,
      });

      return;
    }

    if (!verifyState.code.trim()) {
      setAlert({ tone: "error", text: "Verification code is required." });

      return;
    }

    await runAction(async () => {
      const payload =
        verifyState.method === "email"
          ? await fetchAuthJson<AuthResponse>("/verify-email", {
              method: "POST",

              headers: { "Content-Type": "application/json" },

              body: JSON.stringify({ email, code: verifyState.code }),
            })
          : await fetchAuthJson<AuthResponse>("/verify-phone", {
              method: "POST",

              headers: { "Content-Type": "application/json" },

              body: JSON.stringify({
                email,

                phone:
                  `${verifyState.phone_country_code}${verifyState.phone}`.replace(
                    /\s+/g,
                    "",
                  ),

                code: verifyState.code,
              }),
            });

      handleAuthSuccess(payload);
    });
  }

  async function submitForgot(event: FormEvent) {
    event.preventDefault();

    setAlert(emptyAlert());

    if (!providers?.recovery.email.available) {
      setAlert({
        tone: "error",
        text:
          providers?.recovery.email.reason ||
          "Password reset delivery is unavailable.",
      });

      return;
    }

    if (!isValidEmail(forgotState.email)) {
      setAlert({
        tone: "error",
        text: "Enter a valid email address to generate a reset token.",
      });

      return;
    }

    await runAction(async () => {
      const payload = await fetchAuthJson<{ message: string }>(
        "/forgot-password",
        {
          method: "POST",

          headers: { "Content-Type": "application/json" },

          body: JSON.stringify(forgotState),
        },
      );

      setAlert({
        tone: "success",

        text: payload.message,
      });
    });
  }

  async function submitReset(event: FormEvent) {
    event.preventDefault();

    setAlert(emptyAlert());

    if (!resetState.token.trim()) {
      setAlert({ tone: "error", text: "Reset token is required." });

      return;
    }

    if (resetState.password.length < 8) {
      setAlert({
        tone: "error",
        text: "New password must be at least 8 characters.",
      });

      return;
    }

    await runAction(async () => {
      const payload = await fetchAuthJson<AuthResponse>("/reset-password", {
        method: "POST",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify(resetState),
      });

      handleAuthSuccess(payload);
    });
  }

  function renderOAuthButton(
    label: string,

    provider: ProviderState | undefined,

    href: string,

    icon: "google" | "linkedin",
  ) {
    const Icon = icon === "google" ? GoogleLogo : LinkedInLogo;

    if (provider?.available) {
      return (
        <a
          href={href}
          className="inline-flex items-center justify-center gap-3 rounded-2xl border border-slate-300 px-4 py-3 text-center text-sm font-semibold text-slate-800 transition hover:border-slate-500 hover:bg-slate-50"
        >
          <Icon />

          {label}
        </a>
      );
    }

    return (
      <button
        type="button"
        disabled
        title={provider?.reason || "Unavailable"}
        className="inline-flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-slate-100 px-4 py-3 text-center text-sm font-semibold text-slate-500 disabled:cursor-not-allowed"
      >
        <Icon />

        {label}
      </button>
    );
  }

  return (
    <div
      data-auth-page
      className="min-h-screen bg-[#f4f7fb] px-3 pb-4 pt-0 sm:px-6 sm:py-6 lg:px-8 lg:py-10"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 lg:grid-cols-[1.02fr_0.98fr] lg:gap-6">
        <section className="hidden rounded-b-[2rem] rounded-t-none border border-slate-200 bg-[#0f172a] p-5 text-white shadow-[0_28px_80px_rgba(15,23,42,0.18)] sm:rounded-[2.5rem] sm:p-8 lg:flex lg:flex-col lg:p-10">
          <Link
            href="/"
            className="inline-flex items-center gap-3 transition hover:opacity-90"
          >
            <BrandLogo
              src="/assets/logo/damolix-logo-128.png"
              size={128}
              priority
              imageClassName="h-12 w-12 sm:h-16 sm:w-16"
              label="Damolix"
              labelClassName="text-base font-black"
              subtitle="Secure access and onboarding"
              subtitleClassName="text-[11px] uppercase tracking-[0.24em] text-cyan-100/90"
            />
          </Link>

          <div className="mt-8 max-w-xl sm:mt-10">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-cyan-200">
              Secure access
            </p>

            <h1 className="mt-4 text-4xl font-black tracking-tight sm:text-5xl">
              Seamless sign-in for your entire workspace
            </h1>

            <p className="mt-4 text-sm leading-8 text-slate-200 sm:text-base">
              Create an account, sign in instantly, and stay connected across
              your workspace with a smooth, secure experience designed for
              modern teams.
            </p>
          </div>

          <div className="mt-8 grid gap-4">
            {trustPanels.map((panel) => {
              const Icon = panel.icon;

              return (
                <div
                  key={panel.title}
                  className="rounded-[1.75rem] border border-white/12 bg-white/[0.07] p-5"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-cyan-200">
                      <Icon className="h-5 w-5" />
                    </div>

                    <div>
                      <h2 className="text-lg font-black">{panel.title}</h2>

                      <p className="mt-2 text-sm leading-7 text-slate-200">
                        {panel.body}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-8 rounded-[2rem] border border-white/12 bg-white/[0.06] p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-200">
              Trusted surfaces
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/12 bg-white/[0.05] p-4">
                <div className="flex items-center gap-3 text-white">
                  <GoogleLogo />

                  <span className="text-sm font-semibold">Google</span>
                </div>

                <p>
                  Sign in quickly using your Google account for a faster
                  experience.
                </p>
              </div>

              <div className="rounded-2xl border border-white/12 bg-white/[0.05] p-4">
                <div className="flex items-center gap-3 text-white">
                  <LinkedInLogo />

                  <span className="text-sm font-semibold">LinkedIn</span>
                </div>

                <p>
                  Use your LinkedIn profile to access your workspace
                  effortlessly.
                </p>
              </div>

              {/* <div className="rounded-2xl border border-white/12 bg-white/[0.05] p-4">
                <div className="flex items-center gap-3 text-white">
                  <ShieldCheck className="h-5 w-5 text-cyan-200" />

                  <span className="text-sm font-semibold">
                    PostgreSQL-backed users
                  </span>
                </div>

                <p>All accounts are securely managed to keep your workspace organized and accessible.</p>
              </div> */}
            </div>
          </div>

          <div className="mt-8 grid gap-4">
            {testimonials.map((item) => (
              <div
                key={item.author}
                className="rounded-[1.75rem] border border-white/12 bg-white/[0.05] p-5"
              >
                <div className="flex items-center gap-1 text-amber-300">
                  {Array.from({ length: item.rating }).map((_, index) => (
                    <Star
                      key={`${item.author}-${index}`}
                      className="h-4 w-4 fill-current"
                    />
                  ))}
                </div>

                <div className="mt-3 flex gap-3">
                  <Quote className="mt-1 h-5 w-5 shrink-0 text-cyan-200" />

                  <div>
                    <p className="text-sm leading-7 text-slate-100">
                      {item.quote}
                    </p>

                    <p className="mt-3 text-sm font-semibold text-white">
                      {item.author}
                    </p>

                    <p className="text-xs uppercase tracking-[0.18em] text-cyan-100/80">
                      {item.company}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <Link
              href="/support"
              className="rounded-2xl border border-white/14 bg-white/[0.08] px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/12"
            >
              Open support
            </Link>

            <Link
              href="/privacy"
              className="rounded-2xl border border-white/14 bg-white/[0.08] px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/12"
            >
              Review privacy
            </Link>
          </div>
        </section>

        <section className="col-span-1 min-w-0 w-full rounded-[2rem] border border-slate-200 bg-white p-4 shadow-xl sm:rounded-[2.5rem] sm:p-8">
          <div className="flex flex-wrap gap-2 overflow-hidden">
            {modeOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => changeMode(option.value)}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${mode === option.value ? "bg-slate-950 text-white" : "border border-slate-300 text-slate-700 hover:border-slate-500 hover:bg-slate-50"}`}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="mt-6">
            <h2 className="text-3xl font-black text-slate-950 sm:text-4xl">
              {title}
            </h2>

            <p className="mt-3 text-sm leading-7 text-slate-700">
              Access your account securely and continue where you left off. New
              here? Create an account in seconds.
            </p>

            {providerError ? (
              <p className="mt-3 text-sm text-amber-700">{providerError}</p>
            ) : null}
          </div>

          {alert.text ? (
            <div
              className={`mt-5 rounded-[1.5rem] border p-4 text-sm ${alert.tone === "error" ? "border-rose-200 bg-rose-50 text-rose-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}
            >
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />

                <p>{alert.text}</p>
              </div>
            </div>
          ) : null}

          {mode === "signup" ? (
            <form className="mt-6 grid gap-4" onSubmit={submitSignup}>
              <label className="grid gap-2">
                <span className="text-sm font-semibold text-slate-700">
                  Full name
                </span>

                <input
                  required
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400"
                  placeholder="Full name"
                  value={signupState.name}
                  onChange={(event) =>
                    setSignupState({ ...signupState, name: event.target.value })
                  }
                />
              </label>

              <label className="grid gap-2">
                <span className="text-sm font-semibold text-slate-700">
                  Email
                </span>

                <input
                  required
                  type="email"
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400"
                  placeholder="Email"
                  value={signupState.email}
                  onChange={(event) =>
                    setSignupState({
                      ...signupState,
                      email: event.target.value,
                    })
                  }
                />
              </label>

              <div className="grid gap-4 md:grid-cols-[1.1fr_0.9fr]">
                <CountrySelect
                  label="Your country"
                  value={signupState.country}
                  onChange={(nextValue) =>
                    setSignupState((current) => ({
                      ...current,

                      country: nextValue,

                      billing_country: useSeparateBillingCountry
                        ? current.billing_country
                        : nextValue,

                      phone_country_code: dialCodeForCountry(nextValue),
                    }))
                  }
                />

                <label className="flex items-start gap-3 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={useSeparateBillingCountry}
                    onChange={(event) => {
                      const nextValue = event.target.checked;

                      setUseSeparateBillingCountry(nextValue);

                      if (!nextValue) {
                        setSignupState((current) => ({
                          ...current,
                          billing_country: current.country,
                        }));
                      }
                    }}
                  />

                  <span>Use a different billing country</span>
                </label>

                {useSeparateBillingCountry ? (
                  <CountrySelect
                    label="Billing country"
                    value={signupState.billing_country}
                    onChange={(nextValue) =>
                      setSignupState({
                        ...signupState,
                        billing_country: nextValue,
                      })
                    }
                    helperText="Billing currency updates automatically from the selected billing country."
                  />
                ) : null}
              </div>

              <PhoneNumberField
                label="Phone or WhatsApp number"
                countryCode={signupState.country}
                dialCode={signupState.phone_country_code}
                phone={signupState.phone}
                placeholder="Optional number for SMS or WhatsApp verification"
                helperText="Choose a country code and enter the number in one combined control."
                onCountryChange={({ dialCode, countryCode }) =>
                  setSignupState((current) => ({
                    ...current,

                    phone_country_code: dialCode,

                    country: countryCode,

                    billing_country: useSeparateBillingCountry
                      ? current.billing_country
                      : countryCode,
                  }))
                }
                onPhoneChange={(value) =>
                  setSignupState((current) => ({
                    ...current,

                    phone: normalizePhoneNumber(value),
                  }))
                }
              />

              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                Billing currency for {selectedBillingCountry.label}:{" "}
                <span className="font-bold text-slate-900">
                  {selectedBillingCountry.currency}
                </span>
              </div>

              <label className="grid gap-2">
                <span className="text-sm font-semibold text-slate-700">
                  Password
                </span>

                <input
                  required
                  minLength={8}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400"
                  placeholder="Password"
                  type="password"
                  value={signupState.password}
                  onChange={(event) =>
                    setSignupState({
                      ...signupState,
                      password: event.target.value,
                    })
                  }
                />
              </label>

              <label className="flex items-start gap-3 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={signupState.accepted_terms}
                  onChange={(event) =>
                    setSignupState({
                      ...signupState,
                      accepted_terms: event.target.checked,
                    })
                  }
                />

                <span>
                  I agree to the{" "}
                  <Link
                    href="/terms"
                    className="font-semibold text-slate-950 underline underline-offset-4 transition hover:text-slate-700"
                  >
                    Terms and Conditions
                  </Link>
                  .
                </span>
              </label>

              <label className="flex items-start gap-3 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={signupState.accepted_privacy}
                  onChange={(event) =>
                    setSignupState({
                      ...signupState,
                      accepted_privacy: event.target.checked,
                    })
                  }
                />

                <span>
                  I agree to the{" "}
                  <Link
                    href="/privacy"
                    className="font-semibold text-slate-950 underline underline-offset-4 transition hover:text-slate-700"
                  >
                    Privacy Policy
                  </Link>{" "}
                  and{" "}
                  <Link
                    href="/cookies"
                    className="font-semibold text-slate-950 underline underline-offset-4 transition hover:text-slate-700"
                  >
                    Cookie Policy
                  </Link>
                  .
                </span>
              </label>

              <button
                disabled={busy}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy ? "Creating account…" : "Get started"}

                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          ) : null}

          {mode === "login" ? (
            <form className="mt-6 space-y-4" onSubmit={submitLogin}>
              <label className="grid gap-2">
                <span className="text-sm font-semibold text-slate-700">
                  Email
                </span>

                <input
                  required
                  type="email"
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400"
                  placeholder="Email"
                  value={loginState.email}
                  onChange={(event) =>
                    setLoginState({ ...loginState, email: event.target.value })
                  }
                />
              </label>

              <label className="grid gap-2">
                <span className="text-sm font-semibold text-slate-700">
                  Password
                </span>

                <input
                  required
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400"
                  placeholder="Password"
                  type="password"
                  value={loginState.password}
                  onChange={(event) =>
                    setLoginState({
                      ...loginState,
                      password: event.target.value,
                    })
                  }
                />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                <button
                  type="button"
                  className="font-semibold text-slate-700 transition hover:text-slate-950"
                  onClick={() => changeMode("forgot")}
                >
                  Forgot password?
                </button>

                <button
                  type="button"
                  className="font-semibold text-slate-700 transition hover:text-slate-950"
                  onClick={() => changeMode("signup")}
                >
                  Need an account?
                </button>
              </div>

              <button
                disabled={busy}
                className="w-full rounded-2xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy ? "Signing in…" : "Sign in"}
              </button>
            </form>
          ) : null}

          {mode === "verify" ? (
            <form className="mt-6 space-y-4" onSubmit={submitVerify}>
              {verificationToken ? (
                <div
                  className={`rounded-[1.5rem] border p-4 ${tokenVerifyState === "error" ? "border-rose-200 bg-rose-50 text-rose-700" : "border-sky-200 bg-sky-50 text-sky-800"}`}
                >
                  <p className="text-sm font-semibold">
                    {tokenVerifyState === "pending"
                      ? "Verifying your account..."
                      : tokenVerifyState === "success"
                        ? "Account verified"
                        : "Verification link received"}
                  </p>

                  <p className="mt-2 text-sm">
                    {tokenVerifyState === "pending"
                      ? "Please wait while Damolix confirms your verification link."
                      : tokenVerifyState === "success"
                        ? "Your account has been verified. You can now log in."
                        : "This link will be verified automatically. If it fails, you can switch to manual verification."}
                  </p>

                  {tokenVerifyState === "error" ? (
                    <button
                      type="button"
                      onClick={() => {
                        setTokenVerifyState("idle");

                        router.replace("/auth?mode=verify");
                      }}
                      className="mt-3 inline-flex items-center gap-2 rounded-xl border border-rose-300 px-3 py-2 text-sm font-semibold transition hover:bg-rose-100"
                    >
                      Use manual verification instead
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  ) : null}
                </div>
              ) : null}

              {!verificationToken ? (
                <>
                  <label className="grid gap-2">
                    <span className="text-sm font-semibold text-slate-700">
                      Verification method
                    </span>

                    <select
                      className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900"
                      value={verifyState.method}
                      onChange={(event) =>
                        setVerifyState((current) => ({
                          ...current,
                          method: event.target.value as VerifyMethod,
                        }))
                      }
                    >
                      {verifyMethodOptions.map((option) => {
                        const state = providers?.verification?.[option.value];

                        const availability = state?.available
                          ? "available"
                          : "unavailable";

                        return (
                          <option key={option.value} value={option.value}>
                            {option.label} ({availability})
                          </option>
                        );
                      })}
                    </select>
                  </label>

                  <div
                    className={`rounded-[1.5rem] border p-4 ${selectedVerifyProvider?.available ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-amber-200 bg-amber-50 text-amber-800"}`}
                  >
                    <p className="text-sm font-semibold">
                      {verifyState.method === "email"
                        ? "Email verification selected"
                        : verifyState.method === "sms"
                          ? "SMS verification selected"
                          : "WhatsApp verification selected"}
                    </p>

                    <p className="mt-2 text-sm">
                      {selectedVerifyProvider?.available
                        ? "Only the fields required for this method are shown below."
                        : selectedVerifyProvider?.reason ||
                          "This method is unavailable in the current build."}
                    </p>

                    {!selectedVerifyProvider?.available &&
                    verifyState.method !== "email" ? (
                      <button
                        type="button"
                        onClick={() =>
                          setVerifyState((current) => ({
                            ...current,
                            method: "email",
                          }))
                        }
                        className="mt-3 inline-flex items-center gap-2 rounded-xl border border-amber-300 px-3 py-2 text-sm font-semibold transition hover:bg-amber-100"
                      >
                        Switch to email verification
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    ) : null}
                  </div>

                  {verifyState.method === "email" ? (
                    <label className="grid gap-2">
                      <span className="text-sm font-semibold text-slate-700">
                        Account email
                      </span>

                      <input
                        required
                        type="email"
                        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400"
                        placeholder="Email"
                        value={verifyState.email}
                        onChange={(event) =>
                          setVerifyState({
                            ...verifyState,
                            email: event.target.value,
                          })
                        }
                      />
                    </label>
                  ) : pendingEmail || verifyState.email ? (
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                      Verification will be applied to{" "}
                      <span className="font-semibold text-slate-900">
                        {verifyState.email || pendingEmail}
                      </span>
                      .
                    </div>
                  ) : null}

                  <button
                    type="button"
                    disabled={
                      sendingCode ||
                      (verifyState.method !== "email" &&
                        !selectedVerifyProvider?.available)
                    }
                    onClick={() => requestVerificationCode()}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-900 transition hover:border-slate-500 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 active:scale-[0.99] disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-500"
                  >
                    {sendingCode
                      ? verifyState.method === "email"
                        ? "Sending link…"
                        : "Sending code…"
                      : verifyState.method === "email"
                        ? "Send verification link"
                        : verifyState.code
                          ? "Resend code"
                          : "Send code"}

                    <ArrowRight className="h-4 w-4" />
                  </button>

                  {verifyState.method === "email" ? null : (
                    <>
                      <PhoneNumberField
                        label={
                          verifyState.method === "sms"
                            ? "SMS number"
                            : "WhatsApp number"
                        }
                        countryCode={verifyState.country}
                        dialCode={verifyState.phone_country_code}
                        phone={verifyState.phone}
                        placeholder={`${verifyState.method === "sms" ? "SMS" : "WhatsApp"} number`}
                        helperText="The verification code will be sent to the number in this combined phone field."
                        onCountryChange={({ dialCode, countryCode }) =>
                          setVerifyState((current) => ({
                            ...current,

                            phone_country_code: dialCode,

                            country: countryCode,
                          }))
                        }
                        onPhoneChange={(value) =>
                          setVerifyState((current) => ({
                            ...current,

                            phone: normalizePhoneNumber(value),
                          }))
                        }
                      />

                      <p className="rounded-2xl bg-slate-50 px-4 py-3 text-sm leading-7 text-slate-700">
                        Selected country:{" "}
                        <span className="font-semibold text-slate-900">
                          {selectedVerifyCountry.label}
                        </span>
                        .{" "}
                        {selectedVerifyProvider?.available
                          ? "Enter the code you received for this channel."
                          : selectedVerifyProvider?.reason}
                      </p>
                    </>
                  )}

                  <label className="grid gap-2">
                    <span className="text-sm font-semibold text-slate-700">
                      {verifyState.method === "email"
                        ? "Email verification code"
                        : verifyState.method === "sms"
                          ? "SMS verification code"
                          : "WhatsApp verification code"}
                    </span>

                    <input
                      required
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400"
                      placeholder={`${verifyState.method === "email" ? "Email" : verifyState.method === "sms" ? "SMS" : "WhatsApp"} verification code`}
                      value={verifyState.code}
                      onChange={(event) =>
                        setVerifyState({
                          ...verifyState,
                          code: event.target.value,
                        })
                      }
                    />
                  </label>

                  <button
                    disabled={
                      busy ||
                      (verifyState.method !== "email" &&
                        !selectedVerifyProvider?.available)
                    }
                    className="w-full rounded-2xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {busy ? "Verifying…" : "Confirm account"}
                  </button>
                </>
              ) : null}
            </form>
          ) : null}

          {mode === "forgot" ? (
            <form className="mt-6 space-y-4" onSubmit={submitForgot}>
              <label className="grid gap-2">
                <span className="text-sm font-semibold text-slate-700">
                  Email
                </span>

                <input
                  required
                  type="email"
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400"
                  placeholder="Email"
                  value={forgotState.email}
                  onChange={(event) =>
                    setForgotState({ email: event.target.value })
                  }
                />
              </label>

              <button
                disabled={busy || !providers?.recovery.email.available}
                className="w-full rounded-2xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy ? "Sending reset email…" : "Send reset link"}
              </button>

              {!providers?.recovery.email.available ? (
                <p className="text-sm text-amber-700">
                  {providers?.recovery.email.reason ||
                    "Password reset email delivery is unavailable."}
                </p>
              ) : null}
            </form>
          ) : null}

          {mode === "reset" ? (
            <form className="mt-6 space-y-4" onSubmit={submitReset}>
              <label className="grid gap-2">
                <span className="text-sm font-semibold text-slate-700">
                  Reset token
                </span>

                <input
                  required
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400"
                  placeholder="Reset token"
                  value={resetState.token}
                  onChange={(event) =>
                    setResetState({ ...resetState, token: event.target.value })
                  }
                />
              </label>

              <label className="grid gap-2">
                <span className="text-sm font-semibold text-slate-700">
                  New password
                </span>

                <input
                  required
                  minLength={8}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400"
                  placeholder="New password"
                  type="password"
                  value={resetState.password}
                  onChange={(event) =>
                    setResetState({
                      ...resetState,
                      password: event.target.value,
                    })
                  }
                />
              </label>

              <button
                disabled={busy}
                className="w-full rounded-2xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy ? "Resetting…" : "Reset password"}
              </button>
            </form>
          ) : null}

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {renderOAuthButton(
              "Continue with Google",
              providers?.google,
              urlFromBase(providers?.authApiBaseUrl, authPath("/google/start")),
              "google",
            )}

            {renderOAuthButton(
              "Continue with LinkedIn",
              providers?.linkedin,
              urlFromBase(
                providers?.authApiBaseUrl,
                authPath("/linkedin/start"),
              ),
              "linkedin",
            )}
          </div>

          <div className="mt-3 grid gap-2 text-xs text-slate-500 sm:grid-cols-2">
            <p>
              {providers?.google?.available
                ? "Google sign-in is configured."
                : providers?.google?.reason ||
                  "Google sign-in is not configured yet"}
            </p>

            <p>
              {providers?.linkedin?.available
                ? "LinkedIn sign-in is configured."
                : providers?.linkedin?.reason ||
                  "LinkedIn sign-in is not configured yet"}
            </p>
          </div>

          <div className="mt-8 flex flex-wrap gap-4 text-sm text-slate-500">
            <Link href="/" className="transition hover:text-slate-900">
              Back to home
            </Link>

            <Link href="/support" className="transition hover:text-slate-900">
              Support
            </Link>

            <Link href="/terms" className="transition hover:text-slate-900">
              Terms
            </Link>

            <Link href="/privacy" className="transition hover:text-slate-900">
              Privacy
            </Link>

            <a
              href={SUPPORT_MAILTO}
              className="transition hover:text-slate-900"
            >
              {SUPPORT_EMAIL}
            </a>

            <a href={LEGAL_MAILTO} className="transition hover:text-slate-900">
              {LEGAL_EMAIL}
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6 text-slate-700">
          Loading Damolix authentication...
        </div>
      }
    >
      <AuthPageContent />
    </Suspense>
  );
}
