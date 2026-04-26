"use client";

import Link from "next/link";
import { FormEvent, Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { fetchAuthJson } from "@/lib/api";

type VerifyResponse = {
  message?: string;
};

function VerifyPageContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const [status, setStatus] = useState<"pending" | "success" | "error" | "manual">(
    token ? "pending" : "manual",
  );
  const [message, setMessage] = useState(
    token ? "Verifying your Damolix account..." : "Enter your email address and verification code.",
  );
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("manual");
      setMessage("Enter your email address and verification code.");
      return;
    }

    let cancelled = false;
    setStatus("pending");
    setMessage("Verifying your Damolix account...");

    fetchAuthJson<VerifyResponse>("/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(() => {
        if (cancelled) return;
        setStatus("success");
        setMessage("Your Damolix account has been verified. You can now log in.");
      })
      .catch(() => {
        if (cancelled) return;
        setStatus("error");
        setMessage("Verification link failed. Enter your email address and verification code below.");
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  async function submitManualVerification(event: FormEvent) {
    event.preventDefault();
    if (!email.trim() || !code.trim()) {
      setStatus("manual");
      setMessage("Email address and verification code are required.");
      return;
    }

    setBusy(true);
    try {
      await fetchAuthJson<VerifyResponse>("/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code }),
      });
      setStatus("success");
      setMessage("Your Damolix account has been verified. You can now log in.");
    } catch (error) {
      setStatus("manual");
      setMessage(error instanceof Error ? error.message : "Verification failed.");
    } finally {
      setBusy(false);
    }
  }

  const showManualForm = status === "manual" || status === "error";

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <section className="w-full max-w-lg rounded-[2rem] border border-slate-200 bg-white p-8 shadow-xl">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-500">Damolix verification</p>
        <h1 className="mt-3 text-3xl font-black text-slate-950">Verify your account</h1>
        <p
          className={`mt-4 rounded-2xl border px-4 py-3 text-sm ${
            status === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : status === "pending"
                ? "border-sky-200 bg-sky-50 text-sky-700"
                : "border-amber-200 bg-amber-50 text-amber-700"
          }`}
        >
          {message}
        </p>

        {showManualForm ? (
          <form className="mt-6 space-y-4" onSubmit={submitManualVerification}>
            <label className="grid gap-2">
              <span className="text-sm font-semibold text-slate-700">Account email</span>
              <input
                required
                type="email"
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400"
                placeholder="Email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            <label className="grid gap-2">
              <span className="text-sm font-semibold text-slate-700">Verification code</span>
              <input
                required
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400"
                placeholder="Verification code"
                value={code}
                onChange={(event) => setCode(event.target.value)}
              />
            </label>
            <button
              disabled={busy}
              className="w-full rounded-2xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? "Verifying..." : "Verify account"}
            </button>
          </form>
        ) : null}

        <div className="mt-6 flex flex-wrap gap-4 text-sm">
          <Link href="/auth?mode=login" className="font-semibold text-slate-900 transition hover:text-slate-700">
            Go to login
          </Link>
          <Link href="/auth?mode=verify" className="font-semibold text-slate-700 transition hover:text-slate-950">
            Open verification center
          </Link>
        </div>
      </section>
    </main>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-slate-50 px-6 text-slate-700">Loading verification...</div>}>
      <VerifyPageContent />
    </Suspense>
  );
}
