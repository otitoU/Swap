"use client";

import { useState, useCallback } from "react";
import { Search } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SkillCard } from "@/components/features/skill-card";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { EmptyState } from "@/components/ui/empty-state";
import { useSkillSearch } from "@/hooks/use-search";

const categories = [
  { value: "", label: "All Categories" },
  { value: "Technology", label: "Technology" },
  { value: "Design", label: "Design" },
  { value: "Music", label: "Music" },
  { value: "Language", label: "Language" },
  { value: "Business", label: "Business" },
  { value: "Fitness", label: "Fitness" },
  { value: "Cooking", label: "Cooking" },
  { value: "Writing", label: "Writing" },
  { value: "Photography", label: "Photography" },
  { value: "Other", label: "Other" },
];

export default function MarketplacePage() {
  const { results, isSearching, search, clear } = useSkillSearch();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");

  const handleSearch = useCallback(() => {
    if (query.trim()) {
      search(query, category || undefined);
    } else {
      clear();
    }
  }, [query, category, search, clear]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSearch();
  };

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        title="Marketplace"
        description="Discover skills and find the perfect swap partner."
      />

      {/* Search bar */}
      <div className="flex gap-3">
        <div className="flex-1">
          <Input
            placeholder="Search skills... (e.g., Python, guitar, design)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
          />
        </div>
        <div className="w-48">
          <Select
            options={categories}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
        </div>
        <button
          onClick={handleSearch}
          className="shrink-0 rounded-lg bg-accent px-4 text-white hover:bg-accent-hover transition-colors"
        >
          <Search className="h-5 w-5" />
        </button>
      </div>

      {/* Results */}
      {isSearching ? (
        <LoadingSpinner fullPage />
      ) : results.length > 0 ? (
        <div className="grid md:grid-cols-2 gap-4">
          {results.map((skill) => (
            <SkillCard key={skill.id} skill={skill} showPoster />
          ))}
        </div>
      ) : query ? (
        <EmptyState
          icon={Search}
          title="No results found"
          description="Try adjusting your search terms or category filter."
        />
      ) : (
        <EmptyState
          icon={Search}
          title="Search for skills"
          description="Type a search query to find skills available for swapping."
        />
      )}
    </div>
  );
}
