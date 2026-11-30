"use client";

import useSWR from "swr";
import { useAuth } from "@/components/providers/auth-provider";
import { api } from "@/lib/api";
import type { Profile, ProfileCreate, ProfileUpdate } from "@/lib/types";

export function useProfile(uid?: string | null) {
  const { uid: currentUid, isAuthenticated } = useAuth();
  const targetUid = uid ?? currentUid;

  const { data, error, isLoading, mutate } = useSWR<Profile>(
    isAuthenticated && targetUid ? `/profiles/${targetUid}` : null
  );

  const updateProfile = async (updates: ProfileUpdate) => {
    if (!targetUid) return;
    const updated = await api.patch<Profile>(`/profiles/${targetUid}`, updates);
    mutate(updated, false);
    return updated;
  };

  const upsertProfile = async (profile: ProfileCreate) => {
    const result = await api.post<Profile>("/profiles/upsert", profile);
    mutate(result, false);
    return result;
  };

  const uploadPhoto = async (file: File) => {
    if (!targetUid) return;
    const { url } = await api.upload(`/profiles/${targetUid}/photo`, file);
    mutate((prev) => (prev ? { ...prev, photo_url: url } : prev), false);
    return url;
  };

  const deleteAccount = async () => {
    if (!targetUid) return;
    await api.delete(`/profiles/${targetUid}`);
  };

  return {
    profile: data,
    isLoading,
    error,
    mutate,
    updateProfile,
    upsertProfile,
    uploadPhoto,
    deleteAccount,
    isOwnProfile: targetUid === currentUid,
  };
}
