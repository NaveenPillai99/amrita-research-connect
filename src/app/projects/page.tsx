import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { requireVerifiedMember } from '@/lib/auth/session';
import { AppShell } from '@/components/layout/AppShell';
import { ProjectsClient } from '@/components/projects/ProjectsClient';
import type { Project } from '@/types/database';

export default async function ProjectsPage() {
  const { user, profile } = await requireVerifiedMember();
  if (!profile) redirect('/onboarding');

  const supabase = await createClient();
  const [{ data: projects }, { data: bookmarks }] = await Promise.all([
    supabase
      .from('projects')
      .select(
        `
        *,
        owner:profiles!projects_owner_id_fkey(id, full_name, role),
        mentor:profiles!projects_mentor_id_fkey(id, full_name)
      `
      )
      .order('created_at', { ascending: false }),
    supabase
      .from('bookmarks')
      .select('target_id')
      .eq('user_id', user.id)
      .eq('target_type', 'project'),
  ]);

  return (
    <AppShell profile={profile}>
      <ProjectsClient
        userId={user.id}
        projects={(projects ?? []) as unknown as Project[]}
        initialBookmarks={(bookmarks ?? []).map((b) => b.target_id)}
      />
    </AppShell>
  );
}
