import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { requireVerifiedMember } from '@/lib/auth/session';
import { AppShell } from '@/components/layout/AppShell';
import { NotificationsClient } from '@/components/notifications/NotificationsClient';
import type { NotificationItem } from '@/types/database';

export default async function NotificationsPage() {
  const { user, profile } = await requireVerifiedMember();
  if (!profile) redirect('/onboarding');

  const supabase = await createClient();
  const { data: items } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(50);

  return (
    <AppShell profile={profile}>
      <NotificationsClient
        userId={user.id}
        initialNotifications={(items ?? []) as NotificationItem[]}
        initialPrefs={profile.notification_preferences}
      />
    </AppShell>
  );
}
