"use client";

import useSWR from "swr";
import { useAuth } from "@/components/providers/auth-provider";
import { api } from "@/lib/api";
import type { ReviewListResponse, ReviewCreate, Review } from "@/lib/types";

export function useReviews(uid: string | null) {
  const { isAuthenticated } = useAuth();

  const { data, error, isLoading, mutate } = useSWR<ReviewListResponse>(
    isAuthenticated && uid ? `/reviews/user/${uid}` : null,
    () => api.get<ReviewListResponse>(`/reviews/user/${uid}`, { limit: 50 })
  );

  const submitReview = async (review: ReviewCreate) => {
    const result = await api.post<Review>("/reviews", review);
    mutate();
    return result;
  };

  return {
    reviews: data?.reviews ?? [],
    total: data?.total ?? 0,
    averageRating: data?.average_rating ?? 0,
    isLoading,
    error,
    submitReview,
  };
}

export function useSwapReviews(swapRequestId: string | null) {
  const { isAuthenticated } = useAuth();

  const { data, error, isLoading } = useSWR(
    isAuthenticated && swapRequestId ? `/reviews/swap/${swapRequestId}` : null
  );

  return {
    reviews: data?.reviews ?? [],
    userHasReviewed: data?.user_has_reviewed ?? false,
    canReview: data?.can_review ?? false,
    isLoading,
    error,
  };
}
