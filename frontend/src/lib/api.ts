const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000/api";

const ACCESS_KEY = "bizflow.access";
const REFRESH_KEY = "bizflow.refresh";

// ---------- Types (mirror the DRF serializers) ----------
export type User = {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  is_staff: boolean;
};

export type Paginated<T> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
};

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(status: number, data: unknown, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

// ---------- Token storage ----------
export function getAccessToken(): string | null {
  return typeof window === "undefined" ? null : localStorage.getItem(ACCESS_KEY);
}

export function getRefreshToken(): string | null {
  return typeof window === "undefined" ? null : localStorage.getItem(REFRESH_KEY);
}

function setTokens(access: string, refresh?: string) {
  localStorage.setItem(ACCESS_KEY, access);
  if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

// ---------- Error helper: DRF errors -> one readable string ----------
function extractMessage(data: unknown, fallback: string): string {
  if (data && typeof data === "object") {
    if ("detail" in data && typeof data.detail === "string") return data.detail;
    const messages = Object.values(data)
      .flat(Infinity)
      .filter((m): m is string => typeof m === "string");
    if (messages.length) return messages.join(" ");
  }
  return fallback;
}

// ---------- Refresh (single-flight) ----------
let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refresh = getRefreshToken();
  if (!refresh) return null;

  refreshPromise ??= (async () => {
    try {
      const res = await fetch(`${API_URL}/auth/token/refresh/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh }),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as { access: string };
      setTokens(data.access);
      return data.access;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

// ---------- The one function every request goes through ----------
export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
  retry = true,
): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const access = getAccessToken();
  if (access) headers.set("Authorization", `Bearer ${access}`);

  const res = await fetch(`${API_URL}${path}`, { ...init, headers });

  // Access token expired/invalid -> refresh once, then replay the request
  if (res.status === 401 && retry && getRefreshToken()) {
    const newAccess = await refreshAccessToken();
    if (newAccess) return apiFetch<T>(path, init, false);
    clearTokens(); // refresh token also expired -> must log in again
  }

  const data: unknown = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data, extractMessage(data, res.statusText));
  return data as T;
}

// ---------- Auth endpoints ----------
export async function login(username: string, password: string): Promise<User> {
  const res = await fetch(`${API_URL}/auth/token/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data, extractMessage(data, "Login failed"));
  setTokens(data.access, data.refresh);
  return getMe();
}

export function getMe(): Promise<User> {
  return apiFetch<User>("/auth/me/");
}

// ---------- Form helper: DRF field errors -> { field: "message" } ----------
export function fieldErrors(err: unknown): Record<string, string> {
  if (!(err instanceof ApiError)) return { form: "Cannot reach the server." };
  if (!err.data || typeof err.data !== "object") return { form: err.message };

  const result: Record<string, string> = {};
  for (const [field, value] of Object.entries(err.data)) {
    const key = field === "detail" || field === "non_field_errors" ? "form" : field;
    result[key] = Array.isArray(value) ? value.join(" ") : String(value);
  }
  return result;
}
