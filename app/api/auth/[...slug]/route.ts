import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const jwt = require("jsonwebtoken");

const env = require("../../../../../src/config/env");
const { createStore } = require("../../../../../src/platform/store");
const {
  validateForgotPasswordInput,
  validateLoginInput,
  validateResetPasswordInput,
  validateSignupInput,
  validateVerificationInput,
} = require("../../../../../shared/contracts");
const {
  getEmailDeliveryStatus,
  isWhatsAppDeliveryConfigured,
} = require("../../../../../src/utils/authDelivery");

type StoreContext = {
  store: any;
  mode: string;
};

let storeContextPromise: Promise<StoreContext> | null = null;

function getStoreContext(): Promise<StoreContext> {
  if (!storeContextPromise) {
    storeContextPromise = createStore();
  }
  return storeContextPromise;
}

function json(payload: Record<string, unknown>, status = 200) {
  return NextResponse.json(payload, { status });
}

function ok(payload: Record<string, unknown>, status = 200) {
  return json({ success: true, ...payload }, status);
}

function fail(error: unknown, status = 500) {
  return json(
    {
      success: false,
      error: error instanceof Error ? error.message : String(error || "Request failed"),
    },
    status,
  );
}

function getRequestContext(req: NextRequest) {
  const forwarded = String(req.headers.get("x-forwarded-for") || "")
    .split(",")[0]
    .trim();

  return {
    ipAddress: forwarded || null,
    userAgent: req.headers.get("user-agent") || null,
  };
}

function signAuthToken(user: any) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      account_type: user.account_type,
      onboarding_completed: user.onboarding_completed,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiry },
  );
}

function getBearerToken(req: NextRequest) {
  const authHeader = req.headers.get("authorization") || "";
  const [, token] = authHeader.split(" ");
  return token || null;
}

async function getSessionUser(req: NextRequest, store: any) {
  const token = getBearerToken(req);
  if (!token) return null;

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    return await store.getUserById(payload.sub);
  } catch {
    return null;
  }
}

async function getAuthContext(user: any, store: any) {
  if (!user) {
    return { user: null, workspaces: [], currentWorkspace: null };
  }

  const [workspaces, currentWorkspace] = await Promise.all([
    store.listUserWorkspaces(user.id),
    user.active_workspace_id
      ? store.getWorkspaceContext(user.id, user.active_workspace_id)
      : null,
  ]);

  return { user, workspaces, currentWorkspace };
}

async function buildAuthPayload(user: any, store: any, extras: Record<string, unknown> = {}) {
  const authContext = await getAuthContext(user, store);
  return {
    ...authContext,
    token: signAuthToken(user),
    dashboardPath: user.dashboard_path,
    ...extras,
  };
}

async function parseBody(req: NextRequest) {
  return (await req.json().catch(() => ({}))) as Record<string, unknown>;
}

export async function GET(req: NextRequest, context: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await context.params;
  const { store } = await getStoreContext();
  const path = slug.join("/");

  try {
    if (path === "providers") {
      const emailStatus = await getEmailDeliveryStatus();
      return ok({
        google: {
          available: false,
          reason: "Google OAuth is unavailable from the frontend auth gateway.",
        },
        linkedin: {
          available: false,
          reason: "LinkedIn OAuth is unavailable from the frontend auth gateway.",
        },
        verification: {
          email: {
            available: emailStatus.available,
            reason: emailStatus.reason,
          },
          sms: {
            available: false,
            reason: "SMS verification delivery is not configured in this build.",
          },
          whatsapp: {
            available: isWhatsAppDeliveryConfigured(),
            reason: isWhatsAppDeliveryConfigured()
              ? null
              : "WhatsApp verification delivery is not configured.",
          },
        },
        recovery: {
          email: {
            available: emailStatus.available,
            reason: emailStatus.reason,
          },
        },
      });
    }

    if (path === "session") {
      const user = await getSessionUser(req, store);
      if (!user) return fail("Unauthorized", 401);
      return ok({ ...(await getAuthContext(user, store)), dashboardPath: user.dashboard_path });
    }

    return fail("Not found", 404);
  } catch (error: any) {
    return fail(error, error?.statusCode || 500);
  }
}

export async function POST(req: NextRequest, context: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await context.params;
  const { store } = await getStoreContext();
  const path = slug.join("/");
  const body = await parseBody(req);

  try {
    if (path === "signup") {
      const validation = validateSignupInput(body);
      if (!validation.ok) return json({ success: false, errors: validation.errors }, 400);

      const created = await store.signupUser(validation.data);
      return ok(
        await buildAuthPayload(created.user, store, { verification: created.verification }),
        201,
      );
    }

    if (path === "login") {
      const validation = validateLoginInput(body);
      if (!validation.ok) return json({ success: false, errors: validation.errors }, 400);

      const user = await store.loginUser(validation.data, getRequestContext(req));
      if (user === null) return fail("Invalid credentials", 401);
      if (user === false) return fail("Verify your email before logging in", 403);

      return ok(await buildAuthPayload(user, store));
    }

    if (path === "logout") {
      return ok({ message: "Logged out" });
    }

    if (path === "verification/request") {
      const method = String(body?.method || "email").toLowerCase();
      if (!["email", "sms", "whatsapp"].includes(method)) {
        return fail("Verification method must be email, sms, or whatsapp.", 400);
      }

      const result = await store.requestVerificationCode?.({
        method,
        email: body?.email,
        phone: body?.phone,
        phone_country_code: body?.phone_country_code,
      });

      if (!result) {
        return fail("Account not found for the selected verification destination.", 404);
      }

      return ok({
        method,
        message:
          method === "email"
            ? "A verification code has been sent to your email address."
            : method === "whatsapp"
              ? "A verification code has been sent to your WhatsApp number."
              : "SMS verification is unavailable.",
      });
    }

    if (path === "verify-email") {
      const validation = validateVerificationInput(body);
      if (!validation.ok) return json({ success: false, errors: validation.errors }, 400);

      const user = await store.verifyEmail(validation.data);
      if (user === null) return fail("User not found", 404);
      if (user === false) return fail("Invalid or expired verification code", 400);

      return ok(await buildAuthPayload(user, store, { message: "Email verified" }));
    }

    if (path === "verify-phone") {
      const validation = validateVerificationInput(body);
      if (!validation.ok) return json({ success: false, errors: validation.errors }, 400);

      const user = await store.verifyPhone(validation.data);
      if (user === null) return fail("User not found", 404);
      if (user === false) return fail("Invalid or expired verification code", 400);

      return ok(await buildAuthPayload(user, store, { message: "Phone verified" }));
    }

    if (path === "forgot-password") {
      const validation = validateForgotPasswordInput(body);
      if (!validation.ok) return json({ success: false, errors: validation.errors }, 400);

      await store.forgotPassword(validation.data);
      return ok({
        message: "If the email exists, a password reset email has been sent.",
      });
    }

    if (path === "reset-password") {
      const validation = validateResetPasswordInput(body);
      if (!validation.ok) return json({ success: false, errors: validation.errors }, 400);

      const user = await store.resetPassword(validation.data);
      if (!user) return fail("Invalid or expired reset token", 400);

      return ok(await buildAuthPayload(user, store, { message: "Password reset successful" }));
    }

    return fail("Not found", 404);
  } catch (error: any) {
    return fail(error, error?.statusCode || 500);
  }
}
