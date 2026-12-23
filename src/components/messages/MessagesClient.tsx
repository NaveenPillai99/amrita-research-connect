'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Send,
  Paperclip,
  MessageSquare,
  Flag,
  FolderKanban,
  User,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { formatRelativeDate } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { useToast } from '@/components/providers/ToastProvider';

export interface ConversationItem {
  id: string;
  type: 'direct' | 'project';
  title: string;
  last_read_at: string;
  otherUserId?: string;
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string | null;
  attachment_url: string | null;
  attachment_name: string | null;
  created_at: string;
  sender?: { id: string; full_name: string } | null;
}

export function MessagesClient({
  currentUserId,
  currentUserName,
  conversations,
  initialSelectedId,
  initialMessages,
}: {
  currentUserId: string;
  currentUserName: string;
  conversations: ConversationItem[];
  initialSelectedId: string | null;
  initialMessages: ChatMessage[];
}) {
  const { toast } = useToast();
  const [selectedId, setSelectedId] = useState<string | null>(
    initialSelectedId ?? conversations[0]?.id ?? null
  );
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const selectedConv = conversations.find((c) => c.id === selectedId) ?? null;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  useEffect(() => {
    if (!selectedId) return;
    const supabase = createClient();

    const loadConversationMessages = async () => {
      const { data } = await supabase
        .from('messages')
        .select('*, sender:profiles!messages_sender_id_fkey(id, full_name)')
        .eq('conversation_id', selectedId)
        .order('created_at', { ascending: true })
        .limit(100);
      if (data) setMessages(data as unknown as ChatMessage[]);

      await supabase
        .from('conversation_members')
        .update({ last_read_at: new Date().toISOString() })
        .eq('conversation_id', selectedId)
        .eq('user_id', currentUserId);
    };

    loadConversationMessages();

    const channel = supabase
      .channel(`messages:${selectedId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${selectedId}`,
        },
        async (payload) => {
          const newMsg = payload.new as ChatMessage;
          const { data: sender } = await supabase
            .from('profiles')
            .select('id, full_name')
            .eq('id', newMsg.sender_id)
            .single();
          setMessages((prev) => {
            if (prev.some((m) => m.id === newMsg.id)) return prev;
            return [...prev, { ...newMsg, sender }];
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedId, currentUserId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !text.trim()) return;
    setSending(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from('messages').insert({
        conversation_id: selectedId,
        sender_id: currentUserId,
        content: text.trim(),
      });
      if (error) {
        toast(error.message, 'error');
        return;
      }
      if (selectedConv?.otherUserId) {
        await supabase.from('notifications').insert({
          user_id: selectedConv.otherUserId,
          type: 'new_message',
          title: 'New Message',
          body: `${currentUserName}: ${text.trim().slice(0, 60)}`,
          link: `/messages?c=${selectedId}`,
        });
      }
      setText('');
    } finally {
      setSending(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedId) return;
    if (file.size > 10 * 1024 * 1024) {
      toast('Max file size is 10 MB.', 'error');
      return;
    }
    const supabase = createClient();
    const path = `${selectedId}/${Date.now()}-${file.name}`;
    const { error: uploadError } = await supabase.storage
      .from('chat-attachments')
      .upload(path, file);

    if (uploadError) {
      toast(uploadError.message, 'error');
      return;
    }

    await supabase.from('messages').insert({
      conversation_id: selectedId,
      sender_id: currentUserId,
      content: `Shared file: ${file.name}`,
      attachment_url: path,
      attachment_name: file.name,
    });
    toast('File shared in chat.', 'success');
  };

  const handleReportMessage = async (msgId: string) => {
    const reason = window.prompt('Reason for reporting this message:');
    if (!reason || reason.trim().length < 3) return;
    const supabase = createClient();
    await supabase.from('reports').insert({
      reporter_id: currentUserId,
      target_type: 'message',
      target_id: msgId,
      reason: reason.trim(),
    });
    toast('Message reported to administrators.', 'info');
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Messages</h1>
        <p className="text-sm text-muted-foreground">
          Real-time 1-to-1 chats with accepted connections and project team
          channels.
        </p>
      </div>

      {conversations.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No conversations yet"
          description="Connect with researchers or join a research project team to start messaging."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-3 h-[640px]">
          {/* Conversation List */}
          <div className="rounded-2xl border border-border bg-card overflow-y-auto p-3 space-y-1.5">
            {conversations.map((c) => {
              const active = c.id === selectedId;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedId(c.id)}
                  className={`w-full flex items-center justify-between rounded-xl p-3 text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-maroon text-white'
                      : 'hover:bg-muted text-foreground'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    {c.type === 'project' ? (
                      <FolderKanban className="h-4 w-4 shrink-0" />
                    ) : (
                      <User className="h-4 w-4 shrink-0" />
                    )}
                    <span className="text-sm font-medium truncate">
                      {c.title}
                    </span>
                  </span>
                  <Badge
                    variant={active ? 'default' : 'outline'}
                    className="capitalize shrink-0"
                  >
                    {c.type}
                  </Badge>
                </button>
              );
            })}
          </div>

          {/* Chat Pane */}
          <div className="lg:col-span-2 rounded-2xl border border-border bg-card flex flex-col overflow-hidden">
            <div className="border-b border-border px-5 py-3.5 flex items-center justify-between">
              <div>
                <h2 className="font-semibold text-sm">
                  {selectedConv?.title ?? 'Select a conversation'}
                </h2>
                <p className="text-xs text-muted-foreground capitalize">
                  {selectedConv?.type} conversation · Live via Supabase Realtime
                </p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {messages.map((m) => {
                const isMe = m.sender_id === currentUserId;
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${
                      isMe ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm ${
                        isMe
                          ? 'bg-maroon text-white'
                          : 'bg-muted text-foreground'
                      }`}
                    >
                      {!isMe && (
                        <p className="text-[11px] font-semibold opacity-75 mb-0.5">
                          {m.sender?.full_name ?? 'Member'}
                        </p>
                      )}
                      <p className="whitespace-pre-wrap">{m.content}</p>
                    </div>
                    <div className="flex items-center gap-2 mt-1 px-1">
                      <span className="text-[10px] text-muted-foreground">
                        {formatRelativeDate(m.created_at)}
                      </span>
                      {!isMe && (
                        <button
                          type="button"
                          onClick={() => handleReportMessage(m.id)}
                          className="text-muted-foreground hover:text-red-600 cursor-pointer"
                          title="Report message"
                        >
                          <Flag className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            <form
              onSubmit={handleSend}
              className="border-t border-border p-3 flex items-center gap-2"
            >
              <label
                className="p-2 rounded-xl hover:bg-muted cursor-pointer text-muted-foreground"
                title="Share file"
              >
                <Paperclip className="h-4 w-4" />
                <input
                  type="file"
                  className="hidden"
                  onChange={handleFileUpload}
                />
              </label>
              <Input
                placeholder="Write a message..."
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <Button type="submit" size="sm" disabled={sending || !text.trim()}>
                <Send className="h-4 w-4" /> Send
              </Button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
