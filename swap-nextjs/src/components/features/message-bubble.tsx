"use client";

import { cn, isImageUrl, formatRelativeTime } from "@/lib/utils";
import { FileText, Download } from "lucide-react";
import type { Message } from "@/lib/types";

interface MessageBubbleProps {
  message: Message;
  isOwn: boolean;
}

export function MessageBubble({ message, isOwn }: MessageBubbleProps) {
  if (message.type === "system") {
    return (
      <div className="text-center text-xs text-text-muted py-2">
        {message.content}
      </div>
    );
  }

  return (
    <div className={cn("flex mb-2", isOwn ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[75%] rounded-2xl px-4 py-2.5",
          isOwn
            ? "bg-accent text-white rounded-br-md"
            : "bg-bg-elevated text-text-primary rounded-bl-md"
        )}
      >
        {/* Attachment */}
        {message.attachment_url && (
          <div className="mb-1.5">
            {isImageUrl(message.attachment_url) ? (
              <img
                src={message.attachment_url}
                alt={message.attachment_filename || "attachment"}
                className="rounded-lg max-w-full max-h-60 object-contain"
              />
            ) : (
              <a
                href={message.attachment_url}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  "flex items-center gap-2 rounded-lg border p-2 text-xs",
                  isOwn ? "border-white/20 hover:bg-white/10" : "border-border hover:bg-bg-hover"
                )}
              >
                <FileText className="h-4 w-4 shrink-0" />
                <span className="truncate flex-1">{message.attachment_filename || "File"}</span>
                <Download className="h-3.5 w-3.5 shrink-0" />
              </a>
            )}
          </div>
        )}

        {/* Text */}
        {message.content && (
          <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
        )}

        {/* Time */}
        <p
          className={cn(
            "text-[10px] mt-1",
            isOwn ? "text-white/60" : "text-text-muted"
          )}
        >
          {formatRelativeTime(message.sent_at)}
        </p>
      </div>
    </div>
  );
}
