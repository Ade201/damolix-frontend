const configuredApiBase =
  process.env.NEXT_PUBLIC_API_URL?.trim() ||
  process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ||
  process.env.NEXT_PUBLIC_API_BASE?.trim() ||
  "https://damolix-backend-production.up.railway.app";

function normalizeBase(value: string) {
  return value.replace(/\/+$/, "");
}

const API_BASE = normalizeBase(configuredApiBase);

export function apiUrl(path: string) {
  if (path.startsWith("http")) return path;
  return `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;
}

export function apiOrigin() {
  return API_BASE;
}

export const AUTH_ROUTE_BASE = "/auth";

export function authPath(path: string) {
  return AUTH_ROUTE_BASE + (path.startsWith("/") ? path : "/" + path);
}

export function authUrl(path: string) {
  return apiUrl(authPath(path));
}

function buildRequestHeaders(init?: RequestInit) {
  const headers = new Headers(init?.headers || {});

  if (typeof window !== "undefined") {
    const rawSession =
      window.localStorage.getItem("damolix-auth-session") ||
      window.localStorage.getItem("outreach-auth-session");
    if (rawSession && !headers.has("Authorization")) {
      try {
        const session = JSON.parse(rawSession) as { token?: string };
        if (session.token) {
          headers.set("Authorization", `Bearer ${session.token}`);
        }
      } catch {}
    }
  }

  return headers;
}

async function parseJsonResponse<T>(response: Response) {
  return (await response.json().catch(() => null)) as T & {
    success?: boolean;
    errors?: string[];
    error?: string;
  };
}

function getRequestErrorMessage(
  response: Response,
  payload: {
    success?: boolean;
    errors?: string[];
    error?: string;
  } | null,
) {
  return payload?.errors?.join(" ") || payload?.error || `Request failed with status ${response.status}`;
}

export async function fetchAuthJson<T>(path: string, init?: RequestInit): Promise<T> {
  return fetchJson<T>(authPath(path), init);
}

export async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = buildRequestHeaders(init);
  const response = await fetch(apiUrl(path), { ...init, headers });
  const payload = await parseJsonResponse<T>(response);

  if (!response.ok || (payload && payload.success === false)) {
    throw new Error(getRequestErrorMessage(response, payload));
  }

  return payload;
}
