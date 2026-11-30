"use client";

import { useState, useCallback } from "react";
import { api } from "@/lib/api";
import type { SkillSearchResult, ReciprocalMatchResult } from "@/lib/types";

export function useSkillSearch() {
  const [results, setResults] = useState<SkillSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const search = useCallback(async (query: string, category?: string) => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    setIsSearching(true);
    setError(null);
    try {
      const data = await api.post<SkillSearchResult[]>("/search/skills", {
        query,
        limit: 30,
        category: category || undefined,
      });
      setResults(data);
    } catch (e) {
      setError(e instanceof Error ? e : new Error("Search failed"));
      setResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  const clear = useCallback(() => {
    setResults([]);
    setError(null);
  }, []);

  return { results, isSearching, error, search, clear };
}

export function useMatchSearch() {
  const [results, setResults] = useState<ReciprocalMatchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const findMatches = useCallback(async (offerText: string, needText: string, myUid: string) => {
    setIsSearching(true);
    try {
      const data = await api.post<ReciprocalMatchResult[]>("/match/reciprocal", {
        my_offer_text: offerText,
        my_need_text: needText,
        limit: 20,
        my_uid: myUid,
      });
      setResults(data);
    } catch {
      setResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  return { results, isSearching, findMatches };
}
