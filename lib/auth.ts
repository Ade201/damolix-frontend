"use client";

export type AuthUser = {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  phone_country_code?: string | null;
  role: "platform_admin" | "user";
  auth_provider: string;
  email_verified: boolean;
  phone_verified: boolean;
  country?: string | null;
  billing_country?: string | null;
  account_type: "individual" | "agency" | null;
  primary_use_case: string | null;
  preferred_channels: string[];
  currency_preference: string | null;
  language: string;
  timezone: string | null;
  notification_preferences: {
    email: boolean;
    product: boolean;
    security: boolean;
    billing: boolean;
    digest: string;
  };
  appearance_preferences: {
    theme: string;
    density: string;
    accent: string;
  };
  security_preferences: {
    session_timeout_minutes: number;
    login_alerts: boolean;
  };
  platform_preferences: {
    default_platform: string;
    auto_expand_details: boolean;
  };
  terms_accepted: boolean;
  privacy_accepted: boolean;
  terms_accepted_at: string | null;
  trial_choice: string | null;
  workspace_name: string | null;
  active_workspace_id: number | null;
  onboarding_completed: boolean;
  avatar_url: string | null;
  dashboard_path: string;
};

export type WorkspaceSummary = {
  id: number;
  name: string;
  slug: string | null;
  account_type: string;
  currency_preference: string;
  role: "owner" | "admin" | "manager" | "member" | "viewer";
  plan_code?: string;
  subscription_status?: string;
  is_active: boolean;
};

export type WorkspaceBilling = {
  id?: number;
  plan_code: "free_basic" | "standard" | "premium" | "pro" | "team_agency";
  plan_label: string;
  billing_cycle: "monthly" | "yearly";
  status: string;
  currency: string;
  amount_minor: number;
  provider: string;
  provider_supports_google_pay: boolean;
  trial_ends_at: string | null;
  current_period_ends_at: string | null;
  cancel_at_period_end: boolean;
  limits: { campaigns: number; leads: number; members: number; clients: number };
};

export type WorkspaceUsage = {
  campaigns: number;
  leads: number;
  members: number;
  clients: number;
};

export type WorkspacePaymentMethod = {
  id: number;
  provider: string;
  type: "card" | "google_pay";
  brand: string | null;
  last4: string | null;
  exp_month: number | null;
  exp_year: number | null;
  holder_name: string | null;
  email: string | null;
  is_default: boolean;
};

export type WorkspaceInvoice = {
  id: number;
  plan_code: string;
  currency: string;
  amount_minor: number;
  status: string;
  description: string | null;
  invoice_number: string | null;
  paid_at: string | null;
  due_at: string | null;
  created_at: string;
};

export type WorkspaceContext = {
  workspace: WorkspaceSummary & { role: WorkspaceSummary["role"] };
  members: Array<{ user_id: number; role: WorkspaceSummary["role"]; name: string; email: string | null; phone: string | null }>;
  invitations: Array<{ id: number; email: string; role: WorkspaceSummary["role"]; token?: string; invite_link?: string | null }>;
  clients: Array<{ id: number; name: string; primary_contact_email: string | null }>;
  activity: Array<{ id: number; action_type: string; note: string | null; created_at: string }>;
  billing?: WorkspaceBilling | null;
  usage?: WorkspaceUsage;
  paymentMethods?: WorkspacePaymentMethod[];
  invoices?: WorkspaceInvoice[];
};

export type AuthSession = {
  token: string;
  user: AuthUser;
  dashboardPath: string;
  workspaces?: WorkspaceSummary[];
  currentWorkspace?: WorkspaceContext | null;
};

const SESSION_KEY = "damolix-auth-session";

const LEGACY_SESSION_KEY = "outreach-auth-session";

const COOKIE_KEY = "damolix_auth_token";

function isBrowser() {
  return typeof window !== "undefined";
}

export function getStoredSession(): AuthSession | null {
  if (!isBrowser()) return null;

  const raw = window.localStorage.getItem(SESSION_KEY) || window.localStorage.getItem(LEGACY_SESSION_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as AuthSession;
  } catch {
    return null;
  }
}

export function persistSession(session: AuthSession) {
  if (!isBrowser()) return;
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  window.localStorage.removeItem(LEGACY_SESSION_KEY);
  document.cookie = `${COOKIE_KEY}=${encodeURIComponent(session.token)}; path=/; SameSite=Lax`;
}

export function clearStoredSession() {
  if (!isBrowser()) return;
  window.localStorage.removeItem(SESSION_KEY);
  window.localStorage.removeItem(LEGACY_SESSION_KEY);
  document.cookie = `${COOKIE_KEY}=; path=/; Max-Age=0; SameSite=Lax`;
}

export function getStoredToken() {
  return getStoredSession()?.token || null;
}

export function resolvePostAuthPath(session: AuthSession | null) {
  if (!session) return "/auth";
  if (!session.user) return "/auth";
  if (!session.user.onboarding_completed) return "/onboarding";
  return session.dashboardPath || session.user.dashboard_path || "/dashboard";
}