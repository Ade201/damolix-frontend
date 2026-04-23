const configuredApiBase =
  process.env.NEXT_PUBLIC_API_BASE_URL?.trim() || process.env.NEXT_PUBLIC_API_BASE?.trim() || "";

function normalizeBase(value: string) {
  return value.replace(/\/+$/, "");
}

const API_BASE = configuredApiBase ? normalizeBase(configuredApiBase) : "/api";

export function apiUrl(path: string) {
  if (path.startsWith("http")) return path;
  return `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;
}

export function apiOrigin() {
  return API_BASE;
}

export async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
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

  const response = await fetch(apiUrl(path), { ...init, headers });
  const payload = (await response.json().catch(() => null)) as T & {
    success?: boolean;
    errors?: string[];
    error?: string;
  };

  if (!response.ok || (payload && payload.success === false)) {
    const message =
      payload?.errors?.join(" ") || payload?.error || `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return payload;
}

export { API_BASE };
