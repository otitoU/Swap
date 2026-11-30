"use client";

import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { cn, formatRelativeTime, truncate } from "@/lib/utils";
import type { Conversation } from "@/lib/types";

interface ConversationItemProps {
  conversation: Conversation;
  isActive?: boolean;
}

export function ConversationItem({ conversation, isActive }: ConversationItemProps) {
  const other = conversation.other_participant;

  return (
    <Link
      href={`/conversations/chat?id=${conversation.id}`}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-3 transition-colors",
        isActive ? "bg-bg-elevated" : "hover:bg-bg-elevated/50"
      )}
    >
      <Avatar src={other?.photo_url} name={other?.display_name} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between">
          <span className="font-medium text-sm text-text-primary truncate">
            {other?.display_name || "Unknown"}
          </span>
          {conversation.last_message && (
            <span className="text-xs text-text-muted shrink-0">
              {formatRelativeTime(conversation.last_message.sent_at)}
            </span>
          )}
        </div>
        <div className="flex items-center justify-between">
          <p className="text-xs text-text-muted truncate">
            {conversation.last_message
              ? truncate(conversation.last_message.content || "Attachment", 40)
              : "No messages yet"}
          </p>
          {conversation.unread_count > 0 && (
            <span className="rounded-full bg-accent px-1.5 py-0.5 text-xs text-white min-w-[18px] text-center shrink-0">
              {conversation.unread_count}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
