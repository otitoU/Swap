"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface StarRatingProps {
  rating: number;
  onChange?: (rating: number) => void;
  size?: "sm" | "md";
}

export function StarRating({ rating, onChange, size = "md" }: StarRatingProps) {
  const iconSize = size === "sm" ? "h-4 w-4" : "h-5 w-5";

  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange?.(star)}
          disabled={!onChange}
          className={cn(
            "transition-colors",
            onChange ? "cursor-pointer hover:text-warning" : "cursor-default"
          )}
        >
          <Star
            className={cn(
              iconSize,
              star <= rating ? "fill-warning text-warning" : "text-text-muted"
            )}
          />
        </button>
      ))}
    </div>
  );
}
