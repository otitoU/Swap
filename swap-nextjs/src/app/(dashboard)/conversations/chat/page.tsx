"use client";

import { Suspense, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { MessageBubble } from "@/components/features/message-bubble";
import { ChatInput } from "@/components/features/chat-input";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { useConversation, useMessages } from "@/hooks/use-conversations";

function ChatPageView() {
  const searchParams = useSearchParams();
  const conversationId = searchParams.get("id") ?? "";
  const { conversation } = useConversation(conversationId);
  const { messages, isLoading, sendMessage, uploadAttachment, markRead, currentUid } = useMessages(conversationId);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  // Mark as read when opening
  useEffect(() => {
    if (conversationId) markRead();
  }, [conversationId]); // eslint-disable-line react-hooks/exhaustive-deps

  const other = conversation?.other_participant;

  return (
    <div className="flex flex-col h-[calc(100vh-3rem)] -m-6 lg:-m-8">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-border bg-bg-card px-4 py-3 shrink-0">
        <Link href="/conversations" className="text-text-muted hover:text-text-primary lg:hidden">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <Avatar src={other?.photo_url} name={other?.display_name} size="sm" />
        <div className="min-w-0 flex-1">
          <Link href={`/profile?uid=${other?.uid}`} className="font-medium text-sm text-text-primary hover:text-accent-ink">
            {other?.display_name || "Unknown"}
          </Link>
          {other?.skills_to_offer && (
            <p className="text-xs text-text-muted truncate">{other.skills_to_offer}</p>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {isLoading ? (
          <LoadingSpinner fullPage />
        ) : (
          <>
            {messages.map((msg) => (
              <MessageBubble key={msg.id} message={msg} isOwn={msg.sender_uid === currentUid} />
            ))}
            <div ref={bottomRef} />
          </>
        )}
      </div>

      {/* Input */}
      <ChatInput
        onSend={async (content, url, filename) => { await sendMessage(content, url, filename); }}
        onUpload={async (file) => uploadAttachment(file)}
      />
    </div>
  );
}

// Static export: the id comes from the query string, so the page reads it inside Suspense.
export default function ChatPage() {
  return (
    <Suspense fallback={<LoadingSpinner fullPage />}>
      <ChatPageView />
    </Suspense>
  );
}
