import { Card } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { StarRating } from "@/components/ui/star-rating";
import { formatRelativeTime } from "@/lib/utils";
import type { Review } from "@/lib/types";

interface ReviewCardProps {
  review: Review;
}

export function ReviewCard({ review }: ReviewCardProps) {
  return (
    <Card className="space-y-2">
      <div className="flex items-center gap-3">
        <Avatar src={review.reviewer_photo} name={review.reviewer_name} size="sm" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-text-primary truncate">
            {review.reviewer_name || "Anonymous"}
          </p>
          <p className="text-xs text-text-muted">{formatRelativeTime(review.created_at)}</p>
        </div>
        <StarRating rating={review.rating} size="sm" />
      </div>
      {review.review_text && (
        <p className="text-sm text-text-secondary">{review.review_text}</p>
      )}
      {review.skill_exchanged && (
        <p className="text-xs text-text-muted">
          Skill: {review.skill_exchanged}
          {review.hours_exchanged ? ` (${review.hours_exchanged}h)` : ""}
        </p>
      )}
    </Card>
  );
}
