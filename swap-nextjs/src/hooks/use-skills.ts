"use client";

import useSWR from "swr";
import { useAuth } from "@/components/providers/auth-provider";
import { api } from "@/lib/api";
import type { Skill, SkillCreate, SkillUpdate } from "@/lib/types";

export function useMySkills() {
  const { uid, isAuthenticated } = useAuth();
  const { data, error, isLoading, mutate } = useSWR<Skill[]>(
    isAuthenticated && uid ? `/skills/user/${uid}` : null
  );

  const createSkill = async (skill: SkillCreate) => {
    const created = await api.post<Skill>("/skills", skill);
    mutate();
    return created;
  };

  const updateSkill = async (skillId: string, updates: SkillUpdate) => {
    const updated = await api.put<Skill>(`/skills/${skillId}`, updates);
    mutate();
    return updated;
  };

  const deleteSkill = async (skillId: string) => {
    await api.delete(`/skills/${skillId}`);
    mutate();
  };

  return { skills: data ?? [], isLoading, error, mutate, createSkill, updateSkill, deleteSkill };
}

export function useSkill(skillId: string | null, postedBy?: string) {
  const { uid } = useAuth();
  const { data, error, isLoading } = useSWR<Skill>(
    skillId ? `/skills/${skillId}` : null,
    () => api.get<Skill>(`/skills/${skillId}`, { uid: postedBy || uid || "" })
  );
  return { skill: data, isLoading, error };
}

export function useUserSkills(targetUid: string | null) {
  const { isAuthenticated } = useAuth();
  const { data, error, isLoading } = useSWR<Skill[]>(
    isAuthenticated && targetUid ? `/skills/user/${targetUid}` : null
  );
  return { skills: data ?? [], isLoading, error };
}
