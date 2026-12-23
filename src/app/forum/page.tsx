import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { requireVerifiedMember } from '@/lib/auth/session';
import { AppShell } from '@/components/layout/AppShell';
import { ForumClient } from '@/components/forum/ForumClient';
import type { Discussion } from '@/types/database';

export default async function ForumPage() {
  const { user, profile } = await requireVerifiedMember();
  if (!profile) redirect('/onboarding');

  const supabase = await createClient();
  const [{ data: discussions }, { data: upvotes }, { data: comments }] =
    await Promise.all([
      supabase
        .from('discussions')
        .select('*, author:profiles!discussions_author_id_fkey(id, full_name)')
        .order('created_at', { ascending: false }),
      supabase
        .from('discussion_upvotes')
        .select('discussion_id')
        .eq('user_id', user.id),
      supabase
        .from('comments')
        .select('*, author:profiles!comments_author_id_fkey(id, full_name)')
        .order('created_at', { ascending: true }),
    ]);

  return (
    <AppShell profile={profile}>
      <ForumClient
        currentUserId={user.id}
        initialDiscussions={(discussions ?? []) as unknown as Discussion[]}
        initialUpvotedIds={(upvotes ?? []).map((u) => u.discussion_id)}
        initialComments={(comments ?? []) as unknown as never[]}
      />
    </AppShell>
  );
}
