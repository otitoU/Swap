import { config } from "@/config";

let getTokenFn: (() => Promise<string | null>) | null = null;
let currentUid: string | null = null;

export function setAuthHelpers(
  tokenFn: () => Promise<string | null>,
  uid: string | null
) {
  getTokenFn = tokenFn;
  currentUid = uid;
}

export function setCurrentUid(uid: string | null) {
  currentUid = uid;
}

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

export { ApiError };

async function getHeaders(): Promise<HeadersInit> {
  const headers: HeadersInit = { "Content-Type": "application/json" };
  if (getTokenFn) {
    const token = await getTokenFn();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

function buildUrl(path: string, params?: Record<string, string | number | boolean | undefined>): string {
  const url = new URL(`${config.apiBaseUrl}${path}`);
  if (currentUid) url.searchParams.set("uid", currentUid);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined) url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

async function request<T>(method: string, path: string, options?: {
  params?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  noUid?: boolean;
}): Promise<T> {
  const url = new URL(`${config.apiBaseUrl}${path}`);
  if (!options?.noUid && currentUid) url.searchParams.set("uid", currentUid);
  if (options?.params) {
    for (const [key, value] of Object.entries(options.params)) {
      if (value !== undefined) url.searchParams.set(key, String(value));
    }
  }

  const headers = await getHeaders();
  const res = await fetch(url.toString(), {
    method,
    headers,
    body: options?.body ? JSON.stringify(options.body) : undefined,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "Unknown error");
    throw new ApiError(res.status, text);
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

async function uploadFile(path: string, file: File, params?: Record<string, string>): Promise<{ url: string }> {
  const url = new URL(`${config.apiBaseUrl}${path}`);
  if (currentUid) url.searchParams.set("uid", currentUid);
  if (params) {
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  }

  const formData = new FormData();
  formData.append("file", file);

  const headers: HeadersInit = {};
  if (getTokenFn) {
    const token = await getTokenFn();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(url.toString(), {
    method: "POST",
    headers,
    body: formData,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "Upload failed");
    throw new ApiError(res.status, text);
  }

  const data = await res.json();
  return { url: data.photo_url || data.attachment_url || data.url };
}

// ── Fetcher for SWR ──

export function swrFetcher<T>(path: string): Promise<T> {
  return request<T>("GET", path);
}

export function swrFetcherWithParams<T>(path: string, params: Record<string, string | number | boolean | undefined>): () => Promise<T> {
  return () => request<T>("GET", path, { params });
}

// ── API methods ──

export const api = {
  get: <T>(path: string, params?: Record<string, string | number | boolean | undefined>) =>
    request<T>("GET", path, { params }),

  post: <T>(path: string, body?: unknown, params?: Record<string, string | number | boolean | undefined>) =>
    request<T>("POST", path, { body, params }),

  put: <T>(path: string, body?: unknown, params?: Record<string, string | number | boolean | undefined>) =>
    request<T>("PUT", path, { body, params }),

  patch: <T>(path: string, body?: unknown, params?: Record<string, string | number | boolean | undefined>) =>
    request<T>("PATCH", path, { body, params }),

  delete: <T>(path: string, params?: Record<string, string | number | boolean | undefined>) =>
    request<T>("DELETE", path, { params }),

  upload: uploadFile,

  buildUrl,
};
