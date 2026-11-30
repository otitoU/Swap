"use client";

import { cn, formatRelativeTime } from "@/lib/utils";
import { Bell } from "lucide-react";
import type { Notification } from "@/lib/types";

interface NotificationItemProps {
  notification: Notification;
  onRead: (id: string) => void;
}

export function NotificationItem({ notification, onRead }: NotificationItemProps) {
  return (
    <button
      onClick={() => !notification.read && onRead(notification.id)}
      className={cn(
        "w-full text-left flex items-start gap-3 rounded-lg px-4 py-3 transition-colors",
        notification.read ? "opacity-60" : "bg-bg-elevated hover:bg-bg-hover"
      )}
    >
      <div className="shrink-0 mt-0.5">
        <div
          className={cn(
            "h-8 w-8 rounded-full flex items-center justify-center",
            notification.read ? "bg-bg-elevated" : "bg-accent-muted"
          )}
        >
          <Bell className={cn("h-4 w-4", notification.read ? "text-text-muted" : "text-accent-ink")} />
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-text-primary">{notification.title}</p>
        <p className="text-xs text-text-muted mt-0.5 line-clamp-2">{notification.body}</p>
        <p className="text-xs text-text-muted mt-1">{formatRelativeTime(notification.created_at)}</p>
      </div>
      {!notification.read && (
        <div className="h-2 w-2 rounded-full bg-accent shrink-0 mt-2" />
      )}
    </button>
  );
}
