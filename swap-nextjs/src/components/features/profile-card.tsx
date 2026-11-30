"use client";

import Link from "next/link";
import { MapPin, Star } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import type { ProfileSearchResult, ReciprocalMatchResult } from "@/lib/types";

interface ProfileCardProps {
  profile: ProfileSearchResult | ReciprocalMatchResult;
}

export function ProfileCard({ profile }: ProfileCardProps) {
  const isMatch = "reciprocal_score" in profile;

  return (
    <Card hover>
      <Link href={`/profile?uid=${profile.uid}`} className="block space-y-3">
        <div className="flex items-center gap-3">
          <Avatar src={profile.photo_url} name={profile.display_name} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-text-primary truncate">
              {profile.display_name || "Anonymous"}
            </p>
            {profile.city && profile.show_city && (
              <p className="text-xs text-text-muted flex items-center gap-1">
                <MapPin className="h-3 w-3" /> {profile.city}
              </p>
            )}
            <div className="flex items-center gap-2 mt-1">
              {profile.average_rating > 0 && (
                <span className="flex items-center gap-1 text-xs text-warning">
                  <Star className="h-3.5 w-3.5 fill-warning" />
                  {profile.average_rating.toFixed(1)}
                </span>
              )}
              {isMatch && (
                <Badge variant="accent">
                  {Math.round((profile as ReciprocalMatchResult).reciprocal_score * 100)}% match
                </Badge>
              )}
            </div>
          </div>
        </div>

        {profile.skills_to_offer && (
          <div>
            <p className="text-xs font-medium text-text-muted mb-1">Offers</p>
            <p className="text-sm text-text-secondary line-clamp-2">{profile.skills_to_offer}</p>
          </div>
        )}

        {profile.services_needed && (
          <div>
            <p className="text-xs font-medium text-text-muted mb-1">Needs</p>
            <p className="text-sm text-text-secondary line-clamp-2">{profile.services_needed}</p>
          </div>
        )}
      </Link>
    </Card>
  );
}
