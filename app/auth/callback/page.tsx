"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { apiUrl } from "@/lib/api";
import { persistSession, resolvePostAuthPath, type AuthSession } from "@/lib/auth";

type SessionPayload = {
  user: AuthSession["user"];
  workspaces?: AuthSession["workspaces"];
  currentWorkspace?: AuthSession["currentWorkspace"];
  dashboardPath: string;
};

function AuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [message, setMessage] = useState("Completing Damolix sign-in...");

  useEffect(() => {
    const token = searchParams.get("token");

    if (!token) {
      router.replace("/auth?mode=login");
      return;
    }

    const authToken = token;

    async function completeSession() {
      try {
        const response = await fetch(apiUrl("/auth/session"), {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        });
        const payload = (await response.json().catch(() => null)) as (SessionPayload & {
          success?: boolean;
          errors?: string[];
          error?: string;
        }) | null;

        if (!response.ok || !payload?.user) {
          throw new Error(payload?.errors?.join(" ") || payload?.error || "OAuth session could not be completed.");
        }

        const session: AuthSession = {
          token: authToken,
          dashboardPath: payload.dashboardPath || payload.user.dashboard_path || "/dashboard",
          user: payload.user,
          workspaces: payload.workspaces || [],
          currentWorkspace: payload.currentWorkspace || null,
        };

        persistSession(session);
        router.replace(resolvePostAuthPath(session));
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "OAuth sign-in failed.");
        window.setTimeout(() => router.replace("/auth?mode=login"), 1500);
      }
    }

    completeSession();
  }, [router, searchParams]);

  return <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6 text-slate-700">{message}</div>;
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-slate-50 px-6 text-slate-700">Completing Damolix sign-in...</div>}>
      <AuthCallbackContent />
    </Suspense>
  );
}
