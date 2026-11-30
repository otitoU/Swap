"use client";

import useSWR from "swr";
import { useAuth } from "@/components/providers/auth-provider";
import { api } from "@/lib/api";

export function useUnreadCounts() {
  const { uid, isAuthenticated } = useAuth();

  const { data: msgData } = useSWR<{ total_unread: number }>(
    isAuthenticated && uid ? "/conversations/unread-count" : null,
    () => api.get<{ total_unread: number }>("/conversations/unread-count"),
    { refreshInterval: 30_000 }
  );

  const { data: notifData } = useSWR<{ unread_count: number }>(
    isAuthenticated && uid ? "/notifications/unread-count" : null,
    () => api.get<{ unread_count: number }>("/notifications/unread-count"),
    { refreshInterval: 30_000 }
  );

  return {
    unreadMessages: msgData?.total_unread ?? 0,
    unreadNotifications: notifData?.unread_count ?? 0,
  };
}
