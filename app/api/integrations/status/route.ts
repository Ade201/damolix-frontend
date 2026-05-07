import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { apiUrl } from "@/lib/api";

export async function GET() {
  try {
    const url = apiUrl("/api/integrations/status");
    const cookieHeader = (await cookies()).toString();

    console.debug("[damolix-api] integrations status route upstream URL", {
      url,
      hasCookieHeader: Boolean(cookieHeader),
    });

    const res = await fetch(url, {
      headers: cookieHeader ? { Cookie: cookieHeader } : undefined,
    });

    const data = await res.json();

    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { message: "Failed to fetch integrations" },
      { status: 500 }
    );
  }
}
