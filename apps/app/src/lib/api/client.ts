const TOKEN_KEY = 'zola_access_token';
const DEFAULT_TIMEOUT_MS = 20_000;

export function getApiBaseUrl(): string {
  const envUrl = import.meta.env.VITE_API_URL as string | undefined;
  return (envUrl || 'http://localhost:8000').replace(/\/+$/, '');
}

export function isApiConfigured(): boolean {
  return Boolean(import.meta.env.VITE_API_URL || import.meta.env.DEV);
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export class ApiError extends Error {
  status: number;
  body: unknown;

  constructor(status: number, message: string, body: unknown = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit & { timeoutMs?: number } = {},
): Promise<T> {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, ...fetchInit } = init;
  const token = getStoredToken();
  const headers = new Headers(fetchInit.headers);
  if (!headers.has('Content-Type') && fetchInit.body && !(fetchInit.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let resp: Response;
  try {
    resp = await fetch(`${getApiBaseUrl()}${path}`, {
      ...fetchInit,
      headers,
      signal: fetchInit.signal ?? controller.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      console.error(`[apiFetch] Timeout after ${timeoutMs}ms on ${path}`);
      throw new ApiError(408, 'Request timed out. Please try again.');
    }
    console.error(`[apiFetch] Network/CORS error on ${path}:`, err);
    throw new ApiError(0, 'Unable to reach the server. Please check your connection.');
  } finally {
    clearTimeout(timer);
  }

  if (resp.status === 204) {
    return undefined as T;
  }

  const text = await resp.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      // Non-JSON proxy/gateway response (e.g. HTML 502 Bad Gateway)
      data = text;
    }
  }

  if (!resp.ok) {
    let msg = `Request failed (${resp.status})`;
    if (data && typeof data === 'object') {
      const record = data as Record<string, unknown>;
      if (typeof record.detail === 'string') msg = record.detail;
      else if (typeof record.message === 'string') msg = record.message;
    } else if (resp.status >= 500) {
      msg = `Server error (${resp.status}). Please try again shortly.`;
    }
    console.error(`[apiFetch] HTTP ${resp.status} on ${path}:`, msg);
    throw new ApiError(resp.status, msg, data);
  }

  return data as T;
}
