'use client';

/**
 * React port of a Nuxt `useApi` composable.
 *
 * - `apiFetch` is the `$fetch` equivalent: base URL, JSON in/out, bearer token,
 *   and a single silent refresh + retry when the server answers 401.
 * - `useApi()` returns that client bound to verb helpers (get/post/patch/put/del).
 * - `useApiQuery` / `useApiMutation` wrap TanStack Query so pages never call
 *   `fetch` directly.
 */

import { useMemo } from 'react';
import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryKey,
  type UseMutationOptions,
  type UseQueryOptions,
} from '@tanstack/react-query';

const BASE_URL = '/api';

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public data: unknown = null,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// ---------------------------------------------------------------------------
// Access token (memory only; the refresh token lives in an httpOnly cookie)
// ---------------------------------------------------------------------------

let accessToken: string | null = null;
const expiredListeners = new Set<() => void>();

export function setAccessToken(token: string | null) {
  accessToken = token;
}

/** Called when a refresh fails, i.e. the session is gone. Returns an unsubscribe fn. */
export function onSessionExpired(fn: () => void) {
  expiredListeners.add(fn);
  return () => {
    expiredListeners.delete(fn);
  };
}

// Concurrent 401s share one refresh request.
let refreshing: Promise<string | null> | null = null;

function refreshAccessToken(): Promise<string | null> {
  refreshing ??= fetch(`${BASE_URL}/auth/refresh`, { method: 'POST', credentials: 'include' })
    .then(async (res) => {
      if (!res.ok) return null;
      const body = (await res.json()) as { accessToken: string };
      return body.accessToken;
    })
    .catch(() => null)
    .then((token) => {
      setAccessToken(token);
      if (!token) expiredListeners.forEach((fn) => fn());
      return token;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

// ---------------------------------------------------------------------------
// apiFetch
// ---------------------------------------------------------------------------

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface ApiRequestOptions {
  method?: HttpMethod;
  body?: unknown;
  query?: Record<string, string | number | boolean | null | undefined>;
  headers?: HeadersInit;
  signal?: AbortSignal;
  /** Send the bearer token and refresh on 401. Default true. */
  auth?: boolean;
  /** Return the raw Response instead of parsed JSON (for blobs/downloads). */
  raw?: boolean;
}

function buildUrl(path: string, query?: ApiRequestOptions['query']) {
  const url = `${BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  if (!query) return url;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null) params.set(k, String(v));
  }
  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
}

export async function apiFetch<T = unknown>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query, signal, auth = true, raw = false } = options;
  const isJsonBody = body !== undefined && !(body instanceof FormData) && !(body instanceof Blob);

  const send = () => {
    const headers = new Headers(options.headers);
    headers.set('Accept', 'application/json');
    if (isJsonBody) headers.set('Content-Type', 'application/json');
    if (auth && accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
    return fetch(buildUrl(path, query), {
      method,
      headers,
      body: isJsonBody ? JSON.stringify(body) : (body as BodyInit | undefined),
      credentials: 'include',
      signal,
    });
  };

  let res = await send();
  if (res.status === 401 && auth) {
    // First request after a page load has no access token yet; this is how the
    // session is restored from the refresh cookie.
    if (await refreshAccessToken()) res = await send();
  }

  if (!res.ok) {
    const data = await res.json().catch(() => null);
    const message = (data as { error?: string } | null)?.error ?? res.statusText ?? 'Request failed';
    throw new ApiError(message, res.status, data);
  }

  if (raw) return res as T;
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

// ---------------------------------------------------------------------------
// Hooks
// ---------------------------------------------------------------------------

type VerbOptions = Omit<ApiRequestOptions, 'method' | 'body'>;

export function useApi() {
  return useMemo(
    () => ({
      request: apiFetch,
      get: <T>(path: string, opts?: VerbOptions) => apiFetch<T>(path, { ...opts, method: 'GET' }),
      post: <T>(path: string, body?: unknown, opts?: VerbOptions) =>
        apiFetch<T>(path, { ...opts, method: 'POST', body }),
      put: <T>(path: string, body?: unknown, opts?: VerbOptions) =>
        apiFetch<T>(path, { ...opts, method: 'PUT', body }),
      patch: <T>(path: string, body?: unknown, opts?: VerbOptions) =>
        apiFetch<T>(path, { ...opts, method: 'PATCH', body }),
      del: <T = void>(path: string, opts?: VerbOptions) => apiFetch<T>(path, { ...opts, method: 'DELETE' }),
    }),
    [],
  );
}

export type Api = ReturnType<typeof useApi>;

/**
 * GET `path` through TanStack Query. Pass `path = null` to disable the query
 * (the equivalent of a Nuxt `useFetch` with `immediate: false`).
 */
export function useApiQuery<TQueryFnData, TData = TQueryFnData>(
  key: QueryKey,
  path: string | null,
  options: Omit<UseQueryOptions<TQueryFnData, ApiError, TData>, 'queryKey' | 'queryFn'> & {
    query?: ApiRequestOptions['query'];
  } = {},
) {
  const { query, enabled = true, ...rest } = options;
  return useQuery<TQueryFnData, ApiError, TData>({
    ...rest,
    queryKey: key,
    queryFn: ({ signal }) => apiFetch<TQueryFnData>(path!, { query, signal }),
    enabled: path !== null && enabled,
  });
}

/**
 * Mutation that receives the API client. `invalidate` lists query keys to
 * refetch after success, so callers don't repeat the same onSuccess boilerplate.
 */
export function useApiMutation<TData = unknown, TVariables = void, TContext = unknown>(
  mutationFn: (api: Api, variables: TVariables) => Promise<TData>,
  options: Omit<UseMutationOptions<TData, ApiError, TVariables, TContext>, 'mutationFn'> & {
    invalidate?: QueryKey[] | ((data: TData, variables: TVariables) => QueryKey[]);
  } = {},
) {
  const api = useApi();
  const queryClient = useQueryClient();
  const { invalidate, onSuccess, ...rest } = options;

  return useMutation<TData, ApiError, TVariables, TContext>({
    ...rest,
    mutationFn: (variables) => mutationFn(api, variables),
    onSuccess: async (...args) => {
      const keys = typeof invalidate === 'function' ? invalidate(args[0], args[1]) : invalidate;
      if (keys?.length) {
        await Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      }
      return onSuccess?.(...args);
    },
  });
}
