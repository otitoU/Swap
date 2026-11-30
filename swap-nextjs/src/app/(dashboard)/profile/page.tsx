"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { MapPin, Star, Calendar, Globe, Pencil } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SkillCard } from "@/components/features/skill-card";
import { ReviewCard } from "@/components/features/review-card";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { EmptyState } from "@/components/ui/empty-state";
import { StarRating } from "@/components/ui/star-rating";
import { useProfile } from "@/hooks/use-profile";
import { useUserSkills } from "@/hooks/use-skills";
import { useReviews } from "@/hooks/use-reviews";
import { formatRelativeTime } from "@/lib/utils";

function ProfilePageView() {
  const searchParams = useSearchParams();
  const uid = searchParams.get("uid") ?? "";
  const { profile, isLoading, isOwnProfile } = useProfile(uid);
  const { skills } = useUserSkills(uid);
  const { reviews, averageRating } = useReviews(uid);

  if (isLoading) return <LoadingSpinner fullPage />;
  if (!profile) return <EmptyState title="Profile not found" />;

  return (
    <div className="max-w-4xl space-y-6">
      {/* Header card */}
      <Card className="flex flex-col sm:flex-row items-start gap-6">
        <Avatar src={profile.photo_url} name={profile.display_name} size="xl" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold text-text-primary">
              {profile.display_name || "Anonymous"}
            </h1>
            {profile.account_type === "business" && <Badge variant="accent">Business</Badge>}
          </div>
          {profile.username && (
            <p className="text-sm text-text-muted">@{profile.username}</p>
          )}
          {profile.bio && (
            <p className="text-sm text-text-secondary mt-2">{profile.bio}</p>
          )}
          <div className="flex flex-wrap items-center gap-4 mt-3 text-sm text-text-muted">
            {profile.city && profile.show_city && (
              <span className="flex items-center gap-1"><MapPin className="h-4 w-4" /> {profile.city}</span>
            )}
            {profile.average_rating > 0 && (
              <span className="flex items-center gap-1">
                <Star className="h-4 w-4 fill-warning text-warning" />
                {profile.average_rating.toFixed(1)} ({profile.review_count} reviews)
              </span>
            )}
            <span className="flex items-center gap-1">
              <Calendar className="h-4 w-4" /> Joined {formatRelativeTime(profile.created_at)}
            </span>
            {profile.website && (
              <a href={profile.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-accent-ink hover:underline">
                <Globe className="h-4 w-4" /> Website
              </a>
            )}
          </div>
        </div>
        {isOwnProfile && (
          <Link href="/edit-profile">
            <Button variant="secondary" size="sm"><Pencil className="h-4 w-4" /> Edit</Button>
          </Link>
        )}
      </Card>

      {/* Skills */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <h3 className="font-semibold text-text-primary mb-2">Skills to Offer</h3>
          <p className="text-sm text-text-secondary">{profile.skills_to_offer || "None listed"}</p>
        </Card>
        <Card>
          <h3 className="font-semibold text-text-primary mb-2">Looking to Learn</h3>
          <p className="text-sm text-text-secondary">{profile.services_needed || "None listed"}</p>
        </Card>
      </div>

      {/* Posted skills */}
      {skills.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold text-text-primary mb-3">Posted Skills</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {skills.map((skill) => (
              <SkillCard key={skill.id} skill={skill} />
            ))}
          </div>
        </section>
      )}

      {/* Reviews */}
      {reviews.length > 0 && (
        <section>
          <div className="flex items-center gap-3 mb-3">
            <h2 className="text-lg font-semibold text-text-primary">Reviews</h2>
            <StarRating rating={Math.round(averageRating)} size="sm" />
            <span className="text-sm text-text-muted">({reviews.length})</span>
          </div>
          <div className="space-y-3">
            {reviews.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

// Static export: the id comes from the query string, so the page reads it inside Suspense.
export default function ProfilePage() {
  return (
    <Suspense fallback={<LoadingSpinner fullPage />}>
      <ProfilePageView />
    </Suspense>
  );
}
