"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { formatRelativeTime } from "@/lib/utils";
import type { SwapRequest } from "@/lib/types";

const statusVariant: Record<string, "default" | "accent" | "success" | "warning" | "error"> = {
  pending: "warning",
  accepted: "success",
  declined: "error",
  cancelled: "default",
  completed: "accent",
};

interface SwapRequestCardProps {
  request: SwapRequest;
  direction: "incoming" | "outgoing";
  onAccept?: () => void;
  onDecline?: () => void;
  onCancel?: () => void;
  loading?: boolean;
}

export function SwapRequestCard({
  request,
  direction,
  onAccept,
  onDecline,
  onCancel,
  loading,
}: SwapRequestCardProps) {
  const other =
    direction === "incoming" ? request.requester_profile : request.recipient_profile;
  const isPending = request.status === "pending";

  return (
    <Card className="space-y-3">
      <div className="flex items-start gap-3">
        <Avatar src={other?.photo_url} name={other?.display_name} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Link
              href={`/profile?uid=${other?.uid}`}
              className="font-medium text-text-primary hover:text-accent-ink truncate"
            >
              {other?.display_name || "Unknown"}
            </Link>
            <Badge variant={statusVariant[request.status] || "default"}>
              {request.status}
            </Badge>
            {request.swap_type === "indirect" && (
              <Badge variant="info">{request.points_offered} pts</Badge>
            )}
          </div>
          <p className="text-xs text-text-muted mt-0.5">
            {formatRelativeTime(request.created_at)}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 text-sm">
        {request.requester_offer && (
          <span className="text-text-secondary">{request.requester_offer}</span>
        )}
        <ArrowRight className="h-4 w-4 text-text-muted shrink-0" />
        <span className="text-text-secondary">{request.requester_need}</span>
      </div>

      {request.message && (
        <p className="text-sm text-text-muted italic">&ldquo;{request.message}&rdquo;</p>
      )}

      {/* Actions */}
      <div className="flex gap-2 pt-1">
        {isPending && direction === "incoming" && (
          <>
            <Button size="sm" onClick={onAccept} loading={loading}>Accept</Button>
            <Button size="sm" variant="danger" onClick={onDecline} loading={loading}>Decline</Button>
          </>
        )}
        {isPending && direction === "outgoing" && (
          <Button size="sm" variant="danger" onClick={onCancel} loading={loading}>Cancel</Button>
        )}
        {request.conversation_id && request.status === "accepted" && (
          <Link href={`/conversations/chat?id=${request.conversation_id}`}>
            <Button size="sm" variant="secondary">Open Chat</Button>
          </Link>
        )}
      </div>
    </Card>
  );
}
