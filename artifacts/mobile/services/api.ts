import { Platform } from "react-native";

function resolveApiBase(): string {
  const explicit = process.env.EXPO_PUBLIC_API_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  // Production web build: served on the same domain as the API, so requests to
  // `/api` are routed to the API server by the shared proxy. Use the current
  // origin instead of a baked-in dev domain.
  if (
    Platform.OS === "web" &&
    typeof window !== "undefined" &&
    process.env.NODE_ENV === "production"
  ) {
    return window.location.origin;
  }
  const devDomain = process.env.EXPO_PUBLIC_DOMAIN;
  if (devDomain) {
    const proto =
      Platform.OS === "web" && typeof window !== "undefined"
        ? window.location.protocol
        : "https:";
    return `${proto}//${devDomain.replace(/^https?:\/\//, "")}`;
  }
  return "http://localhost:8080";
}

export const API_BASE: string = resolveApiBase();

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const url = `${API_BASE}/api${path}`;
  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  });
  let body: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }
  if (!res.ok) {
    const errMsg =
      (body &&
        typeof body === "object" &&
        "error" in body &&
        (body as { error: string }).error) ||
      `Request failed (${res.status})`;
    const err = new Error(String(errMsg)) as Error & {
      status?: number;
      body?: unknown;
    };
    err.status = res.status;
    // Preserve the parsed response body so callers can recover structured
    // server data (e.g. quota info on 402 Payment Required).
    err.body = body;
    throw err;
  }
  return body as T;
}

// Discriminate between server-returned errors (where the server replied
// with a status code we can act on, e.g. 401/403 → sign out) and pure
// network failures (no response at all → keep cached session). Without
// this distinction, transient outages would silently log everyone out.
export function getErrorStatus(e: unknown): number | null {
  if (e && typeof e === "object" && "status" in e) {
    const s = (e as { status?: unknown }).status;
    return typeof s === "number" ? s : null;
  }
  return null;
}

export const api = {
  get: <T,>(path: string) => request<T>(path),
  post: <T,>(path: string, body?: unknown) =>
    request<T>(path, {
      method: "POST",
      body: body ? JSON.stringify(body) : undefined,
    }),
  patch: <T,>(path: string, body?: unknown) =>
    request<T>(path, {
      method: "PATCH",
      body: body ? JSON.stringify(body) : undefined,
    }),
  delete: <T,>(path: string, body?: unknown) =>
    request<T>(path, {
      method: "DELETE",
      body: body ? JSON.stringify(body) : undefined,
    }),
};
