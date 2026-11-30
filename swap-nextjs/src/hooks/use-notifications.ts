"use client";

import useSWR from "swr";
import { useAuth } from "@/components/providers/auth-provider";
import { api } from "@/lib/api";
import type { Notification } from "@/lib/types";

export function useNotifications() {
  const { uid, isAuthenticated } = useAuth();

  const { data, error, isLoading, mutate } = useSWR<{ notifications: Notification[] }>(
    isAuthenticated && uid ? "/notifications" : null,
    () => api.get<{ notifications: Notification[] }>("/notifications", { limit: 50 }),
    { refreshInterval: 30_000 }
  );

  const markAsRead = async (notificationId: string) => {
    await api.patch(`/notifications/${notificationId}/read`);
    mutate();
  };

  const markAllRead = async () => {
    await api.patch("/notifications/read-all");
    mutate();
  };

  return {
    notifications: data?.notifications ?? [],
    isLoading,
    error,
    mutate,
    markAsRead,
    markAllRead,
  };
}
