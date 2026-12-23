import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { requireVerifiedMember } from '@/lib/auth/session';
import { AppShell } from '@/components/layout/AppShell';
import {
  ConnectionsClient,
  type ConnectionRecord,
} from '@/components/connections/ConnectionsClient';

export default async function ConnectionsPage() {
  const { user, profile } = await requireVerifiedMember();
  if (!profile) redirect('/onboarding');

  const supabase = await createClient();
  const { data: rows } = await supabase
    .from('connections')
    .select(
      `
      id,
      requester_id,
      addressee_id,
      status,
      created_at,
      requester:profiles!connections_requester_id_fkey(id, full_name, role, specialization),
      addressee:profiles!connections_addressee_id_fkey(id, full_name, role, specialization)
    `
    )
    .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`)
    .order('created_at', { ascending: false });

  const mapped: ConnectionRecord[] = (rows ?? []).map((r: Record<string, unknown>) => {
    const req = Array.isArray(r.requester) ? r.requester[0] : r.requester;
    const addr = Array.isArray(r.addressee) ? r.addressee[0] : r.addressee;
    const other = r.requester_id === user.id ? addr : req;
    return {
      id: r.id as string,
      requester_id: r.requester_id as string,
      addressee_id: r.addressee_id as string,
      status: r.status as string,
      created_at: r.created_at as string,
      other: other as ConnectionRecord['other'],
    };
  });

  return (
    <AppShell profile={profile}>
      <ConnectionsClient
        currentUserId={user.id}
        currentUserName={profile.full_name}
        initialConnections={mapped}
      />
    </AppShell>
  );
}
