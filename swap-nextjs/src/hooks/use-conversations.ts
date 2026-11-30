"use client";

import useSWR from "swr";
import { useAuth } from "@/components/providers/auth-provider";
import { api } from "@/lib/api";
import type { Conversation, ConversationListResponse, Message } from "@/lib/types";

export function useConversations() {
  const { uid, isAuthenticated } = useAuth();

  const { data, error, isLoading, mutate } = useSWR<ConversationListResponse>(
    isAuthenticated && uid ? `/conversations` : null,
    () => api.get<ConversationListResponse>("/conversations", { limit: 50 }),
    { refreshInterval: 15_000 }
  );

  return {
    conversations: data?.conversations ?? [],
    total: data?.total ?? 0,
    isLoading,
    error,
    mutate,
  };
}

export function useConversation(conversationId: string | null) {
  const { isAuthenticated } = useAuth();

  const { data, error, isLoading } = useSWR<Conversation>(
    isAuthenticated && conversationId ? `/conversations/${conversationId}` : null
  );

  return { conversation: data, isLoading, error };
}

export function useMessages(conversationId: string | null) {
  const { uid, isAuthenticated } = useAuth();

  const { data, error, isLoading, mutate } = useSWR<Message[]>(
    isAuthenticated && conversationId ? `/conversations/${conversationId}/messages` : null,
    () => api.get<Message[]>(`/conversations/${conversationId}/messages`, { limit: 100 }),
    { refreshInterval: 10_000 }
  );

  const sendMessage = async (content: string, attachmentUrl?: string, attachmentFilename?: string) => {
    if (!conversationId) return;
    const msg = await api.post<Message>(`/conversations/${conversationId}/messages`, {
      content,
      attachment_url: attachmentUrl,
      attachment_filename: attachmentFilename,
    });
    mutate((prev) => (prev ? [...prev, msg] : [msg]), false);
    return msg;
  };

  const uploadAttachment = async (file: File) => {
    if (!conversationId) return;
    const { url } = await api.upload(`/conversations/${conversationId}/attachments`, file);
    return { url, filename: file.name };
  };

  const markRead = async () => {
    if (!conversationId) return;
    await api.post(`/conversations/${conversationId}/mark-read`);
  };

  return {
    messages: data ?? [],
    isLoading,
    error,
    mutate,
    sendMessage,
    uploadAttachment,
    markRead,
    currentUid: uid,
  };
}
