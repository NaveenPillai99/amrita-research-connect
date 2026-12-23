import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { requireVerifiedMember } from '@/lib/auth/session';
import { AppShell } from '@/components/layout/AppShell';
import { MatchesClient } from '@/components/matches/MatchesClient';

export default async function MatchesPage() {
  const { user, profile } = await requireVerifiedMember();
  if (!profile) redirect('/onboarding');

  const supabase = await createClient();
  const { data: conns } = await supabase
    .from('connections')
    .select('requester_id, addressee_id, status')
    .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);

  const connectionMap: Record<string, string> = {};
  for (const c of conns ?? []) {
    const otherId =
      c.requester_id === user.id ? c.addressee_id : c.requester_id;
    connectionMap[otherId] = c.status;
  }

  return (
    <AppShell profile={profile}>
      <MatchesClient
        currentUser={profile}
        initialConnectionMap={connectionMap}
      />
    </AppShell>
  );
}
