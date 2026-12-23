import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { requireVerifiedMember } from '@/lib/auth/session';
import { AppShell } from '@/components/layout/AppShell';
import {
  MessagesClient,
  type ChatMessage,
  type ConversationItem,
} from '@/components/messages/MessagesClient';

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ c?: string }>;
}) {
  const { c: initialConvId } = await searchParams;
  const { user, profile } = await requireVerifiedMember();
  if (!profile) redirect('/onboarding');

  const supabase = await createClient();
  const { data: memberRows } = await supabase
    .from('conversation_members')
    .select(
      'conversation_id, last_read_at, conversation:conversations(id, type, title, project_id)'
    )
    .eq('user_id', user.id);

  const convIds = (memberRows ?? []).map((r) => r.conversation_id);
  const { data: peerRows } =
    convIds.length > 0
      ? await supabase
          .from('conversation_members')
          .select('conversation_id, user:profiles(id, full_name)')
          .in('conversation_id', convIds)
          .neq('user_id', user.id)
      : { data: [] };

  const peerMap = new Map<string, { id: string; full_name: string }>();
  for (const row of peerRows ?? []) {
    const r = row as {
      conversation_id: string;
      user: { id: string; full_name: string } | { id: string; full_name: string }[] | null;
    };
    const u = Array.isArray(r.user) ? r.user[0] : r.user;
    if (u) peerMap.set(r.conversation_id, u);
  }

  const conversations: ConversationItem[] = (memberRows ?? []).map(
    (row: Record<string, unknown>) => {
      const conv = Array.isArray(row.conversation)
        ? row.conversation[0]
        : row.conversation;
      const c = conv as { id: string; type: 'direct' | 'project'; title: string | null };
      const peer = peerMap.get(c.id);
      return {
        id: c.id,
        type: c.type,
        title:
          c.type === 'project'
            ? c.title || 'Project Team Chat'
            : peer?.full_name || 'Direct Message',
        last_read_at: row.last_read_at as string,
        otherUserId: c.type === 'direct' ? peer?.id : undefined,
      };
    }
  );

  const activeId = initialConvId ?? conversations[0]?.id ?? null;
  let initialMessages: ChatMessage[] = [];
  if (activeId) {
    const { data } = await supabase
      .from('messages')
      .select('*, sender:profiles!messages_sender_id_fkey(id, full_name)')
      .eq('conversation_id', activeId)
      .order('created_at', { ascending: true })
      .limit(100);
    initialMessages = (data ?? []) as unknown as ChatMessage[];
  }

  return (
    <AppShell profile={profile}>
      <MessagesClient
        currentUserId={user.id}
        currentUserName={profile.full_name}
        conversations={conversations}
        initialSelectedId={activeId}
        initialMessages={initialMessages}
      />
    </AppShell>
  );
}
