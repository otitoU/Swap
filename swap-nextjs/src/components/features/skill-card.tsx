"use client";

import Link from "next/link";
import { Clock, MapPin, Star } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Tag } from "@/components/ui/tag";
import type { Skill, SkillSearchResult } from "@/lib/types";

interface SkillCardProps {
  skill: Skill | SkillSearchResult;
  showPoster?: boolean;
}

export function SkillCard({ skill, showPoster }: SkillCardProps) {
  const isSearchResult = "poster_name" in skill;

  return (
    <Card hover className="space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <Link
            href={`/post-skill/edit?id=${skill.id}`}
            className="text-base font-semibold text-text-primary hover:text-accent-ink transition-colors line-clamp-1"
          >
            {skill.title}
          </Link>
          <div className="flex items-center gap-2 mt-1">
            <Badge>{skill.category}</Badge>
            <Badge variant="accent">{skill.difficulty}</Badge>
          </div>
        </div>
        <div className="flex items-center gap-1 text-text-muted text-xs shrink-0">
          <Clock className="h-3.5 w-3.5" />
          {skill.estimated_hours}h
        </div>
      </div>

      <p className="text-sm text-text-secondary line-clamp-2">{skill.description}</p>

      {skill.tags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {skill.tags.slice(0, 4).map((tag) => (
            <Tag key={tag}>{tag}</Tag>
          ))}
          {skill.tags.length > 4 && (
            <Tag>+{skill.tags.length - 4}</Tag>
          )}
        </div>
      )}

      {showPoster && isSearchResult && (
        <div className="flex items-center gap-2 pt-2 border-t border-border">
          <Avatar src={skill.poster_photo_url} name={skill.poster_name} size="sm" />
          <div className="min-w-0 flex-1">
            <Link
              href={`/profile?uid=${skill.posted_by}`}
              className="text-sm font-medium text-text-primary hover:text-accent-ink truncate block"
            >
              {skill.poster_name || "Anonymous"}
            </Link>
            {skill.poster_city && (
              <span className="text-xs text-text-muted flex items-center gap-1">
                <MapPin className="h-3 w-3" /> {skill.poster_city}
              </span>
            )}
          </div>
          {skill.poster_average_rating > 0 && (
            <span className="flex items-center gap-1 text-xs text-warning">
              <Star className="h-3.5 w-3.5 fill-warning" />
              {skill.poster_average_rating.toFixed(1)}
            </span>
          )}
        </div>
      )}
    </Card>
  );
}
