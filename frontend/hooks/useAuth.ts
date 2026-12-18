"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { authApi } from "@/lib/api";
import { useAuthStore } from "@/lib/store";
import type { User } from "@/lib/types";

export function useCurrentUser() {
  const { user, token, setAuth, clearAuth } = useAuthStore();

  const { data, isLoading, error, refetch } = useQuery<User>({
    queryKey: ["auth", "me"],
    queryFn: () => authApi.me().then((res) => res.data),
    enabled: !!token,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  if (data && !user) {
    setAuth(data, token!);
  }

  if (error && token) {
    clearAuth();
  }

  return {
    user: user || data,
    isLoading,
    isAuthenticated: !!user || !!data,
    refetch,
  };
}

export function useLogin() {
  const queryClient = useQueryClient();
  const { setAuth } = useAuthStore();

  return useMutation({
    mutationFn: (data: { email: string; password: string }) => authApi.login(data),
    onSuccess: (response) => {
      const { access_token, ...user } = response.data;
      setAuth(user, access_token);
      queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      queryClient.invalidateQueries({ queryKey: ["taste"] });
      queryClient.invalidateQueries({ queryKey: ["recommendations"] });
    },
  });
}

export function useRegister() {
  const queryClient = useQueryClient();
  const { setAuth } = useAuthStore();

  return useMutation({
    mutationFn: (data: { email: string; password: string; name?: string }) => authApi.register(data),
    onSuccess: (response) => {
      const { access_token, ...user } = response.data;
      setAuth(user, access_token);
      queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const { clearAuth } = useAuthStore();

  return () => {
    clearAuth();
    queryClient.clear();
  };
}