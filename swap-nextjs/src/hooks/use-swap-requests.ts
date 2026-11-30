"use client";

import useSWR from "swr";
import { useAuth } from "@/components/providers/auth-provider";
import { api } from "@/lib/api";
import type { SwapRequest, SwapRequestCreate, SwapRequestStatus, SkillLevel } from "@/lib/types";

export function useSwapRequests(direction: "incoming" | "outgoing", status?: SwapRequestStatus) {
  const { uid, isAuthenticated } = useAuth();
  const params: Record<string, string> = {};
  if (status) params.status = status;

  const key = isAuthenticated && uid
    ? `/swap-requests/${direction}?uid=${uid}${status ? `&status=${status}` : ""}`
    : null;

  const { data, error, isLoading, mutate } = useSWR<SwapRequest[]>(
    key,
    () => api.get<SwapRequest[]>(`/swap-requests/${direction}`, params)
  );

  return { requests: data ?? [], isLoading, error, mutate };
}

export function useSwapRequestActions() {
  const { uid } = useAuth();

  const createRequest = async (body: SwapRequestCreate) => {
    // The API names the sender with requester_uid (and checks it against the token).
    return api.post<SwapRequest>("/swap-requests", body, { requester_uid: uid ?? undefined });
  };

  const respondToRequest = async (requestId: string, action: "accept" | "decline", message?: string) => {
    return api.post<SwapRequest>(`/swap-requests/${requestId}/respond`, { action, message });
  };

  const cancelRequest = async (requestId: string) => {
    return api.delete(`/swap-requests/${requestId}`);
  };

  const confirmCompletion = async (requestId: string, hours: number, skillLevel: SkillLevel, notes?: string) => {
    return api.post<SwapRequest>(`/swap-requests/${requestId}/confirm-completion`, {
      hours,
      skill_level: skillLevel,
      notes,
    });
  };

  return { createRequest, respondToRequest, cancelRequest, confirmCompletion };
}
