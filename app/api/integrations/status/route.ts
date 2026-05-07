import { NextResponse } from "next/server";
import { apiUrl } from "@/lib/api";

export async function GET() {
  try {
    const url = apiUrl("/api/integrations/status");

    console.debug("[damolix-api] integrations status route upstream URL", {
      url,
    });

    const res = await fetch(url, {
      credentials: "include",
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
