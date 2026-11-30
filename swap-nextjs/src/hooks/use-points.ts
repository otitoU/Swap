"use client";

import useSWR from "swr";
import { useAuth } from "@/components/providers/auth-provider";
import { api } from "@/lib/api";
import type { PointsBalance, PointsTransaction } from "@/lib/types";

export function usePoints() {
  const { uid, isAuthenticated } = useAuth();

  const { data: balance, error: balanceError, isLoading: balanceLoading, mutate: mutateBalance } = useSWR<PointsBalance>(
    isAuthenticated && uid ? "/points/balance" : null
  );

  const { data: history, error: historyError, isLoading: historyLoading, mutate: mutateHistory } = useSWR<PointsTransaction[]>(
    isAuthenticated && uid ? "/points/history" : null,
    () => api.get<PointsTransaction[]>("/points/history", { limit: 50 })
  );

  const refresh = () => {
    mutateBalance();
    mutateHistory();
  };

  return {
    balance,
    history: history ?? [],
    isLoading: balanceLoading || historyLoading,
    error: balanceError || historyError,
    refresh,
  };
}
