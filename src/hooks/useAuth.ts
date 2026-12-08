'use client';

/**
 * React port of a Nuxt `useAuth` composable, backed by TanStack Query.
 *
 * The current user lives in the query cache under `authKeys.me`, so every
 * component calling `useAuth()` shares one request and one source of truth.
 */

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, apiFetch, onSessionExpired, setAccessToken } from './useApi';

export interface User {
  id: number;
  email: string;
  name: string | null;
  createdAt: string;
}

export interface Credentials {
  email: string;
  password: string;
}

export interface RegisterInput extends Credentials {
  name?: string;
}

interface AuthResponse {
  user: User;
  accessToken: string;
}

export const authKeys = {
  me: ['auth', 'me'] as const,
};

async function fetchMe({ signal }: { signal: AbortSignal }): Promise<User | null> {
  try {
    const { user } = await apiFetch<{ user: User }>('/auth/me', { signal });
    return user;
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) return null;
    throw err;
  }
}

export function useAuth() {
  const queryClient = useQueryClient();
  const router = useRouter();

  const me = useQuery<User | null, ApiError>({
    queryKey: authKeys.me,
    queryFn: fetchMe,
    staleTime: 5 * 60_000,
    retry: false,
  });

  // A failed token refresh anywhere in the app signs the user out here.
  useEffect(
    () => onSessionExpired(() => queryClient.setQueryData(authKeys.me, null)),
    [queryClient],
  );

  const startSession = ({ user, accessToken }: AuthResponse) => {
    setAccessToken(accessToken);
    queryClient.setQueryData(authKeys.me, user);
  };

  const login = useMutation<AuthResponse, ApiError, Credentials>({
    mutationFn: (body) => apiFetch('/auth/login', { method: 'POST', body, auth: false }),
    onSuccess: startSession,
  });

  const register = useMutation<AuthResponse, ApiError, RegisterInput>({
    mutationFn: (body) => apiFetch('/auth/register', { method: 'POST', body, auth: false }),
    onSuccess: startSession,
  });

  const logout = useMutation<void, ApiError, void>({
    mutationFn: () => apiFetch('/auth/logout', { method: 'POST', auth: false }),
    onSettled: () => {
      setAccessToken(null);
      queryClient.clear();
      queryClient.setQueryData(authKeys.me, null);
      router.replace('/login');
    },
  });

  const updateProfile = useMutation<{ user: User }, ApiError, { name: string }>({
    mutationFn: (body) => apiFetch('/auth/me', { method: 'PATCH', body }),
    onSuccess: ({ user }) => queryClient.setQueryData(authKeys.me, user),
  });

  // The server signs out every other session and returns a fresh one for this tab.
  const changePassword = useMutation<AuthResponse, ApiError, { currentPassword: string; newPassword: string }>({
    mutationFn: (body) => apiFetch('/auth/change-password', { method: 'POST', body }),
    onSuccess: startSession,
  });

  const requestPasswordReset = useMutation<void, ApiError, { email: string }>({
    mutationFn: (body) => apiFetch('/auth/forgot-password', { method: 'POST', body, auth: false }),
  });

  const resetPassword = useMutation<void, ApiError, { token: string; password: string }>({
    mutationFn: (body) => apiFetch('/auth/reset-password', { method: 'POST', body, auth: false }),
  });

  return {
    user: me.data ?? null,
    isAuthenticated: !!me.data,
    /** True until we know whether a session exists. */
    isLoading: me.isPending,
    error: me.error,
    refetch: me.refetch,
    login,
    register,
    logout,
    updateProfile,
    changePassword,
    requestPasswordReset,
    resetPassword,
  };
}
