import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifySessionToken } from "@/lib/session";

export async function GET() {
  try {
    /**
     * 1. Read session cookie
     */
    const cookieStore = await cookies();
    const token = cookieStore.get("session")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    /**
     * 2. Verify token → extract userId
     */
    const session = await verifySessionToken(token);

    if (!session?.userId) {
      return NextResponse.json(
        { message: "Invalid session" },
        { status: 401 }
      );
    }

    /**
     * 3. Query integrations table
     */
    const integrations =
      await prisma.userIntegrations.findUnique({
        where: {
          userId: session.userId,
        },
        select: {
          linkedinConnected: true,
          whatsappConnected: true,
          emailConnected: true,
        },
      });

    /**
     * 4. Return onboarding flags
     */
    return NextResponse.json({
      linkedin_connected:
        integrations?.linkedinConnected ?? false,
      whatsapp_connected:
        integrations?.whatsappConnected ?? false,
      email_connected:
        integrations?.emailConnected ?? false,
    });
  } catch (error) {
    console.error("Integrations status error:", error);

    return NextResponse.json(
      { message: "Failed to load integrations" },
      { status: 500 }
    );
  }
}