"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { fetchJson } from "@/lib/api";
import {
  getStoredSession,
  persistSession,
  resolvePostAuthPath,
  type AuthSession,
} from "@/lib/auth";

// 👇 keep all your types + logic EXACTLY the same

export default function InviteClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [preview, setPreview] = useState<any>(null);

  async function acceptInvite() {
    const stored = getStoredSession();

    if (!stored) {
      router.replace(
        `/auth?mode=login&invite_token=${encodeURIComponent(token)}`,
      );
      return;
    }

    setAccepting(true);

    type InviteAcceptResponse = {
      user: AuthSession["user"];
      workspaces: AuthSession["workspaces"];
      currentWorkspace: AuthSession["currentWorkspace"];
      dashboardPath: string;
    };

    try {
      const payload = await fetchJson<InviteAcceptResponse>(
        `/workspaces/invites/${encodeURIComponent(token)}/accept`,
        {
          method: "POST",
        },
      );

      const nextSession: AuthSession = {
        ...stored,
        user: payload.user,
        workspaces: payload.workspaces,
        currentWorkspace: payload.currentWorkspace,
        dashboardPath: payload.dashboardPath,
      };

      persistSession(nextSession);

      setMessage("Invitation accepted. Your workspace access is ready.");
      router.replace(resolvePostAuthPath(nextSession));
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Invitation could not be accepted.",
      );
    } finally {
      setAccepting(false);
    }
  }

  useEffect(() => {
    if (!token) {
      setMessage("Invitation token is missing.");
      setLoading(false);
      return;
    }

    let cancelled = false;
    type InvitePreview = {
      invitation: {
        workspace_name: string;
        email: string;
        role: string;
        expires_at: string;
      };
    };

    fetchJson<InvitePreview>(`/workspaces/invites/${encodeURIComponent(token)}`)
      .then((payload) => {
        if (cancelled) return;
        setPreview(payload.invitation);
      })
      .catch((error) => {
        if (cancelled) return;
        setMessage(
          error instanceof Error
            ? error.message
            : "Invitation could not be loaded.",
        );
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    if (loading || !token || !getStoredSession()) return;
    acceptInvite().catch(() => null);
  }, [loading, token]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
      <div className="w-full max-w-xl rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
          Workspace invitation
        </p>

        <h1 className="mt-3 text-3xl font-black text-slate-900">
          Join Damolix
        </h1>

        <p className="mt-3 text-sm text-slate-600">
          {preview
            ? `You’ve been invited to join ${preview.workspace_name} on Damolix as ${preview.role}.`
            : "Damolix is preparing your invitation."}
        </p>

        {message && (
          <div className="mt-4 rounded-3xl border border-sky-200 bg-sky-50 p-4 text-sky-700">
            {message}
          </div>
        )}

        {preview && (
          <div className="mt-5 rounded-3xl bg-slate-50 p-4 text-sm text-slate-700">
            <p>Invite email: {preview.email}</p>
            <p>Expires: {new Date(preview.expires_at).toLocaleString()}</p>
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() =>
              acceptInvite().catch((error) =>
                setMessage(
                  error instanceof Error
                    ? error.message
                    : "Invitation could not be accepted.",
                ),
              )
            }
            disabled={accepting || loading || !token}
            className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {accepting ? "Accepting…" : "Accept invitation"}
          </button>

          <Link
            href={
              token
                ? `/auth?mode=login&invite_token=${encodeURIComponent(token)}`
                : "/auth?mode=login"
            }
            className="rounded-2xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700"
          >
            Log in or sign up
          </Link>
        </div>
      </div>
    </div>
  );
}
