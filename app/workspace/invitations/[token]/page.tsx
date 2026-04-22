"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { fetchJson } from "@/lib/api";
import { getStoredSession, persistSession, resolvePostAuthPath, type AuthSession } from "@/lib/auth";

type InviteResponse = {
  user: AuthSession["user"];
  workspaces: AuthSession["workspaces"];
  currentWorkspace: AuthSession["currentWorkspace"];
  dashboardPath: string;
};

export default function WorkspaceInvitationPage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);

  async function acceptInvite() {
    const stored = getStoredSession();
    if (!stored) {
      router.replace(`/auth?mode=login`);
      return;
    }

    const payload = await fetchJson<InviteResponse>(`/workspaces/invitations/${params.token}/accept`, {
      method: "POST",
    });
    const nextSession: AuthSession = {
      ...stored,
      user: payload.user,
      workspaces: payload.workspaces,
      currentWorkspace: payload.currentWorkspace,
      dashboardPath: payload.dashboardPath,
    };
    persistSession(nextSession);
    router.replace(resolvePostAuthPath(nextSession));
  }

  async function rejectInvite() {
    await fetchJson(`/workspaces/invitations/${params.token}/reject`, { method: "POST" });
    setMessage("Invitation rejected.");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
      <div className="w-full max-w-xl rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Workspace invitation</p>
        <h1 className="mt-3 text-3xl font-black text-slate-900">Join team workspace</h1>
        <p className="mt-3 text-sm text-slate-600">Accept to join the shared workspace, gain the invited role, and switch into that workspace immediately.</p>
        {message ? <div className="mt-4 rounded-3xl border border-sky-200 bg-sky-50 p-4 text-sky-700">{message}</div> : null}
        <div className="mt-6 flex gap-3">
          <button type="button" onClick={() => acceptInvite().catch((error) => setMessage(error.message))} className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white">
            Accept invite
          </button>
          <button type="button" onClick={() => rejectInvite().catch((error) => setMessage(error.message))} className="rounded-2xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700">
            Reject invite
          </button>
        </div>
      </div>
    </div>
  );
}
