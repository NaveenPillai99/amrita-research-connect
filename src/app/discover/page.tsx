import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { requireVerifiedMember } from '@/lib/auth/session';
import { fetchEnrichedProfiles } from '@/lib/data/researchers';
import { AppShell } from '@/components/layout/AppShell';
import { DiscoverClient } from '@/components/discover/DiscoverClient';
import type { Campus, Department } from '@/types/database';

export default async function DiscoverPage() {
  const { user, profile } = await requireVerifiedMember();
  if (!profile) redirect('/onboarding');

  const supabase = await createClient();
  const [
    researchers,
    { data: campuses },
    { data: departments },
    { data: bookmarks },
    { data: conns },
  ] = await Promise.all([
    fetchEnrichedProfiles({ excludeUserId: user.id, limit: 120 }),
    supabase.from('campuses').select('*').eq('is_active', true).order('name'),
    supabase.from('departments').select('*').eq('is_active', true).order('name'),
    supabase
      .from('bookmarks')
      .select('target_id')
      .eq('user_id', user.id)
      .eq('target_type', 'researcher'),
    supabase
      .from('connections')
      .select('requester_id, addressee_id, status')
      .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`),
  ]);

  const connectionMap: Record<string, string> = {};
  for (const c of conns ?? []) {
    const otherId =
      c.requester_id === user.id ? c.addressee_id : c.requester_id;
    connectionMap[otherId] = c.status;
  }

  return (
    <AppShell profile={profile}>
      <DiscoverClient
        currentUser={profile}
        researchers={researchers}
        campuses={(campuses ?? []) as Campus[]}
        departments={(departments ?? []) as Department[]}
        initialBookmarkedIds={(bookmarks ?? []).map((b) => b.target_id)}
        initialConnectionMap={connectionMap}
      />
    </AppShell>
  );
}
