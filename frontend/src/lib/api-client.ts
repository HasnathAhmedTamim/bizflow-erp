import { ApiError, messageFromData } from "@/lib/api-errors";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000/api";

const ACCESS_KEY = "bizflow.access";
const REFRESH_KEY = "bizflow.refresh";

/** DRF PageNumberPagination envelope. */
export type Paginated<T> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
};

// ---------- Token storage (browser only) ----------
const isBrowser = () => typeof window !== "undefined";

export const tokenStorage = {
  getAccess: (): string | null => (isBrowser() ? localStorage.getItem(ACCESS_KEY) : null),
  getRefresh: (): string | null => (isBrowser() ? localStorage.getItem(REFRESH_KEY) : null),
  set(access: string, refresh?: string) {
    localStorage.setItem(ACCESS_KEY, access);
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

// ---------- Helpers ----------
type QueryValue = string | number | boolean | null | undefined;

/** "/products/" + { search: "mouse", page: 2 } -> "/products/?search=mouse&page=2" (empty values skipped). */
export function withQuery(path: string, params: Record<string, QueryValue>): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "" && value !== false) {
      query.set(key, String(value));
    }
  }
  const qs = query.toString();
  return qs ? `${path}?${qs}` : path;
}

async function parseBody(res: Response): Promise<unknown> {
  return res.status === 204 ? null : res.json().catch(() => null);
}

/** Unauthenticated JSON POST: login and token refresh. Never triggers a refresh itself. */
export async function publicPost<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await parseBody(res);
  if (!res.ok) throw new ApiError(res.status, data, messageFromData(data, "Request failed"));
  return data as T;
}

// ---------- Token refresh (single-flight: parallel 401s share one refresh call) ----------
let refreshPromise: Promise<string | null> | null = null;

function refreshAccessToken(): Promise<string | null> {
  const refresh = tokenStorage.getRefresh();
  if (!refresh) return Promise.resolve(null);

  refreshPromise ??= publicPost<{ access: string }>("/auth/token/refresh/", { refresh })
    .then(({ access }) => {
      tokenStorage.set(access);
      return access;
    })
    .catch(() => null)
    .finally(() => {
      refreshPromise = null;
    });
  return refreshPromise;
}

// ---------- Authenticated requests ----------
/**
 * Every authenticated request goes through here:
 * adds the Bearer token, refreshes once on 401 and replays, and throws ApiError on failure.
 */
export async function apiFetch<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const access = tokenStorage.getAccess();
  if (access) headers.set("Authorization", `Bearer ${access}`);

  const res = await fetch(`${API_URL}${path}`, { ...init, headers });

  if (res.status === 401 && retry && tokenStorage.getRefresh()) {
    if (await refreshAccessToken()) return apiFetch<T>(path, init, false);
    tokenStorage.clear(); // refresh token expired too -> must log in again
  }

  const data = await parseBody(res);
  if (!res.ok) throw new ApiError(res.status, data, messageFromData(data, res.statusText));
  return data as T;
}

export const api = {
  get: <T>(path: string) => apiFetch<T>(path),
  post: <T>(path: string, body: unknown) =>
    apiFetch<T>(path, { method: "POST", body: JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown) =>
    apiFetch<T>(path, { method: "PATCH", body: JSON.stringify(body) }),
};
