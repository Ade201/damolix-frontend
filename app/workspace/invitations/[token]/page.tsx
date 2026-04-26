"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

export default function WorkspaceInvitationPage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();

  useEffect(() => {
    router.replace(`/invite?token=${encodeURIComponent(params.token)}`);
  }, [params.token, router]);

  return null;
}
