"use client";

import { MessageCircle } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { ConversationItem } from "@/components/features/conversation-item";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { useConversations } from "@/hooks/use-conversations";

export default function ConversationsPage() {
  const { conversations, isLoading } = useConversations();

  if (isLoading) return <LoadingSpinner fullPage />;

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title="Messages" description="Your conversations with swap partners." />

      {conversations.length === 0 ? (
        <EmptyState
          icon={MessageCircle}
          title="No conversations yet"
          description="Accept a swap request to start chatting."
        />
      ) : (
        <div className="rounded-xl border border-border bg-bg-card divide-y divide-border">
          {conversations.map((conv) => (
            <ConversationItem key={conv.id} conversation={conv} />
          ))}
        </div>
      )}
    </div>
  );
}
