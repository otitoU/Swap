"use client";

import { useState, useRef } from "react";
import { Send, Paperclip, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface ChatInputProps {
  onSend: (content: string, attachmentUrl?: string, attachmentFilename?: string) => Promise<void>;
  onUpload: (file: File) => Promise<{ url: string; filename: string } | undefined>;
  disabled?: boolean;
}

export function ChatInput({ onSend, onUpload, disabled }: ChatInputProps) {
  const [text, setText] = useState("");
  const [attachment, setAttachment] = useState<{ url: string; filename: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSend = async () => {
    const content = text.trim();
    if (!content && !attachment) return;

    setSending(true);
    try {
      await onSend(content, attachment?.url, attachment?.filename);
      setText("");
      setAttachment(null);
    } finally {
      setSending(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const result = await onUpload(file);
      if (result) setAttachment(result);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="border-t border-border bg-bg-card p-3">
      {attachment && (
        <div className="mb-2 flex items-center gap-2 rounded-lg bg-bg-elevated px-3 py-2 text-xs text-text-secondary">
          <Paperclip className="h-3.5 w-3.5" />
          <span className="truncate flex-1">{attachment.filename}</span>
          <button onClick={() => setAttachment(null)}>
            <X className="h-3.5 w-3.5 text-text-muted hover:text-text-primary" />
          </button>
        </div>
      )}
      <div className="flex items-end gap-2">
        <input
          ref={fileRef}
          type="file"
          className="hidden"
          onChange={handleFileChange}
        />
        <button
          onClick={() => fileRef.current?.click()}
          disabled={disabled || uploading}
          className="shrink-0 p-2 text-text-muted hover:text-text-primary transition-colors disabled:opacity-50"
        >
          <Paperclip className={cn("h-5 w-5", uploading && "animate-pulse")} />
        </button>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a message..."
          rows={1}
          disabled={disabled}
          className="flex-1 resize-none rounded-lg border border-border bg-bg-elevated px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none"
        />
        <button
          onClick={handleSend}
          disabled={disabled || sending || (!text.trim() && !attachment)}
          className="shrink-0 rounded-lg bg-accent p-2 text-white hover:bg-accent-hover transition-colors disabled:opacity-50"
        >
          <Send className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
