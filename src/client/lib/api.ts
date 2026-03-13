// src/client/lib/api.ts
// Central fetch wrapper. All API calls go through here.

import { toast } from './toast';

type ApiResponse<T> = { data: T; meta?: Record<string, unknown> };
type ApiError = { error: { message: string; code: string; details?: unknown } };

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const res = await fetch(`/api${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });

  const json = await res.json().catch(() => null);

  if (!res.ok) {
    const errMsg = (json as ApiError)?.error?.message ?? 'An unexpected error occurred';
    toast.error(errMsg);
    throw new Error(errMsg);
  }

  return json as ApiResponse<T>;
}

export const api = {
  get:    <T>(path: string) =>
    request<T>(path),

  post:   <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(body) }),

  put:    <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PUT', body: JSON.stringify(body) }),

  patch:  <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PATCH', body: JSON.stringify(body) }),

  delete: <T>(path: string) =>
    request<T>(path, { method: 'DELETE' }),
};
