const configuredApiBase =
  process.env.NEXT_PUBLIC_API_URL?.trim() ||
  process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ||
  process.env.NEXT_PUBLIC_API_BASE?.trim() ||
  "";

function normalizeBase(value: string) {
  return value.replace(/\/+$/, "");
}

function getImplicitLocalApiBase() {
  if (typeof window === "undefined") return "http://localhost:3000";
  const { protocol, hostname, port } = window.location;
  if (hostname === "localhost" || hostname === "127.0.0.1") {
    if (port && port !== "3000") {
      return `${protocol}//${hostname}:3000`;
    }
    return `${protocol}//${hostname}${port ? `:${port}` : ""}`;
  }
  return "/api";
}

export function apiUrl(path: string) {
  const base = configuredApiBase ? normalizeBase(configuredApiBase) : getImplicitLocalApiBase();
  if (path.startsWith("http")) return path;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

export function apiOrigin() {
  return configuredApiBase ? normalizeBase(configuredApiBase) : getImplicitLocalApiBase();
}

export const AUTH_ROUTE_BASE = "/auth-api";

export function authPath(path: string) {
  return AUTH_ROUTE_BASE + (path.startsWith("/") ? path : "/" + path);
}

export function authUrl(path: string) {
  return apiUrl(authPath(path));
}

function getAuthRequestCandidates(path: string) {
  const route = authPath(path);
  const candidates = [apiUrl(route)];
  const apiBase = apiOrigin();

  if (apiBase === "/api") {
    candidates.push(route);
  } else if (apiBase.endsWith("/api")) {
    candidates.push(`${apiBase.slice(0, -4)}${route}`);
  } else if (/^https?:\/\//i.test(apiBase)) {
    candidates.push(`${apiBase}/api${route}`);
  }

  if (typeof window !== "undefined") {
    const { hostname } = window.location;
    if (hostname === "localhost" || hostname === "127.0.0.1") {
      candidates.push(`http://127.0.0.1:3000${route}`);
      candidates.push(`http://localhost:3000${route}`);
      candidates.push(`http://127.0.0.1:3000/api${route}`);
      candidates.push(`http://localhost:3000/api${route}`);
    }
  }

  return [...new Set(candidates)];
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
  const headers = buildRequestHeaders(init);
  let lastError: Error | null = null;

  for (const candidate of getAuthRequestCandidates(path)) {
    try {
      const response = await fetch(candidate, { ...init, headers: new Headers(headers) });
      const payload = await parseJsonResponse<T>(response);

      if (response.ok && (!payload || payload.success !== false)) {
        return payload;
      }

      const message = getRequestErrorMessage(response, payload);
      if (response.status !== 404) {
        throw new Error(message);
      }

      lastError = new Error(message);
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
    }
  }

  throw lastError || new Error("Failed to fetch");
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
