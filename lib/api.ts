/* -------------------------------------------------- */
/* API BASE RESOLUTION */
/* -------------------------------------------------- */

function normalizeBase(value?: string) {
  return value?.trim().replace(/\/+$/, "") || "";
}

function unique(values: string[]) {
  return Array.from(new Set(values.filter(Boolean)));
}

function isCurrentBrowserOrigin(value: string) {
  if (typeof window === "undefined" || !value) return false;

  try {
    return new URL(value).origin === window.location.origin;
  } catch {
    return false;
  }
}

/* -------------------------------------------------- */
/* ENV-AWARE BASE URL SELECTION */
/* -------------------------------------------------- */

function apiBaseCandidates() {
  return unique([
    normalizeBase(process.env.NEXT_PUBLIC_API_BASE_URL),
    normalizeBase(process.env.NEXT_PUBLIC_API_BASE),
    normalizeBase(process.env.NEXT_PUBLIC_BACKEND_URL),
    normalizeBase(process.env.PUBLIC_BACKEND_URL),
    normalizeBase(process.env.NEXT_PUBLIC_API_URL),
    "https://api.damolix.com",
    "https://damolix.com",
  ]);
}

function resolveApiBase() {
  const candidates = apiBaseCandidates();

  if (typeof window === "undefined") {
    return candidates[0] || "https://api.damolix.com";
  }

  return (
    candidates.find((candidate) => !isCurrentBrowserOrigin(candidate)) ||
    candidates[0] ||
    "https://api.damolix.com"
  );
}

const API_BASE = resolveApiBase();

if (typeof window !== "undefined") {
  console.debug("[damolix-api] runtime API base", {
    apiBase: API_BASE,
    candidates: apiBaseCandidates(),
    href: window.location.href,
  });
}

/* -------------------------------------------------- */
/* URL HELPERS */
/* -------------------------------------------------- */

export function apiUrl(path: string) {
  if (path.startsWith("http")) return path;
  const url = `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;

  if (typeof window !== "undefined") {
    console.debug("[damolix-api] constructed request URL", {
      apiBase: API_BASE,
      path,
      url,
      href: window.location.href,
    });
  }

  return url;
}

export function apiOrigin() {
  return API_BASE;
}

/* -------------------------------------------------- */
/* AUTH ROUTES */
/* -------------------------------------------------- */

export const AUTH_ROUTE_BASE = "/auth";

export function authPath(path: string) {
  return AUTH_ROUTE_BASE + (path.startsWith("/") ? path : "/" + path);
}

export function authUrl(path: string) {
  return apiUrl(authPath(path));
}

export function urlFromBase(baseUrl: string | undefined, path: string) {
  const base = normalizeBase(baseUrl);
  if (!base) return apiUrl(path);
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

/* -------------------------------------------------- */
/* HEADER BUILDER */
/* -------------------------------------------------- */

function shouldSetJsonContentType(init?: RequestInit) {
  const body = init?.body;
  if (!body) return false;
  if (typeof FormData !== "undefined" && body instanceof FormData) return false;
  if (typeof Blob !== "undefined" && body instanceof Blob) return false;
  if (typeof ArrayBuffer !== "undefined" && body instanceof ArrayBuffer) return false;
  return true;
}

function buildRequestHeaders(init?: RequestInit) {
  const headers = new Headers(init?.headers || {});

  if (shouldSetJsonContentType(init) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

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

/* -------------------------------------------------- */
/* RESPONSE PARSING */
/* -------------------------------------------------- */

async function parseJsonResponse<T>(response: Response) {
  return (await response.json().catch(() => null)) as
    | (T & {
        success?: boolean;
        errors?: string[];
        error?: string;
      })
    | null;
}

function getRequestErrorMessage(
  response: Response,
  payload: {
    success?: boolean;
    errors?: string[];
    error?: string;
  } | null,
) {
  return (
    payload?.errors?.join(" ") ||
    payload?.error ||
    `Request failed (${response.status})`
  );
}

/* -------------------------------------------------- */
/* GOOGLE PROVIDER DETECTOR */
/* -------------------------------------------------- */

function hasAvailableGoogleProvider(payload: unknown) {
  return Boolean(
    payload &&
      typeof payload === "object" &&
      "google" in payload &&
      (payload as { google?: { available?: unknown } }).google?.available === true,
  );
}

/* -------------------------------------------------- */
/* AUTH FETCH */
/* -------------------------------------------------- */

export async function fetchAuthJson<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const route = authPath(path);

  if (route !== "/auth/providers") {
    return fetchJson<T>(route, init);
  }

  const urls = unique([API_BASE, ...apiBaseCandidates()]).map((base) =>
    urlFromBase(base, route),
  );

  let firstPayload: T | null = null;
  let lastError: unknown = null;

  for (const url of urls) {
    try {
      const headers = buildRequestHeaders(init);

      const response = await fetch(url, {
        ...init,
        headers,
        cache: "no-store",
        credentials: init?.credentials || "include",
      });

      const payload = await parseJsonResponse<T>(response);

      if (!response.ok || payload?.success === false) {
        throw new Error(getRequestErrorMessage(response, payload));
      }

      const sourcedPayload = {
        ...(payload && typeof payload === "object" ? payload : {}),
        authApiBaseUrl: new URL(url).origin,
      } as T;

      if (!firstPayload) firstPayload = sourcedPayload;

      if (hasAvailableGoogleProvider(sourcedPayload)) {
        return sourcedPayload;
      }
    } catch (error) {
      lastError = error;
    }
  }

  if (firstPayload) return firstPayload;

  throw lastError instanceof Error
    ? lastError
    : new Error("Auth provider status could not be loaded.");
}

/* -------------------------------------------------- */
/* STANDARD FETCH */
/* -------------------------------------------------- */

export async function fetchJson<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const headers = buildRequestHeaders(init);

  const response = await fetch(apiUrl(path), {
    ...init,
    headers,
    cache: "no-store",
    credentials: init?.credentials || "include",
  });

  const payload = await parseJsonResponse<T>(response);

  if (!response.ok || payload?.success === false) {
    throw new Error(getRequestErrorMessage(response, payload));
  }

  return payload as T;
}
