import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { requireVerifiedMember } from '@/lib/auth/session';
import { AppShell } from '@/components/layout/AppShell';
import { CreateProjectForm } from '@/components/projects/CreateProjectForm';
import type { Campus, Department } from '@/types/database';

export default async function CreateProjectPage() {
  const { user, profile } = await requireVerifiedMember();
  if (!profile) redirect('/onboarding');

  const supabase = await createClient();
  const [{ data: campuses }, { data: departments }, { data: facultyList }] =
    await Promise.all([
      supabase.from('campuses').select('*').eq('is_active', true).order('name'),
      supabase
        .from('departments')
        .select('*')
        .eq('is_active', true)
        .order('name'),
      supabase
        .from('profiles')
        .select('id, full_name')
        .eq('role', 'faculty')
        .eq('is_suspended', false)
        .order('full_name'),
    ]);

  return (
    <AppShell profile={profile}>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Publish Research Opportunity
          </h1>
          <p className="text-sm text-muted-foreground">
            Recruit collaborators across Amrita campuses and launch a private
            team workspace.
          </p>
        </div>
        <CreateProjectForm
          ownerId={user.id}
          campuses={(campuses ?? []) as Campus[]}
          departments={(departments ?? []) as Department[]}
          facultyList={facultyList ?? []}
        />
      </div>
    </AppShell>
  );
}
