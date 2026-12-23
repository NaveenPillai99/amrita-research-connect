import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { requireVerifiedMember } from '@/lib/auth/session';
import { AppShell } from '@/components/layout/AppShell';
import { ProjectDetailClient } from '@/components/projects/ProjectDetailClient';
import type { Project } from '@/types/database';

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user, profile } = await requireVerifiedMember();
  if (!profile) redirect('/onboarding');

  const supabase = await createClient();
  const { data: project } = await supabase
    .from('projects')
    .select(
      `
      *,
      owner:profiles!projects_owner_id_fkey(id, full_name, role),
      mentor:profiles!projects_mentor_id_fkey(id, full_name, role)
    `
    )
    .eq('id', id)
    .single();

  if (!project) notFound();

  const [{ data: memberRows }, { data: appRows }, { data: myApp }] =
    await Promise.all([
      supabase
        .from('project_members')
        .select('id, role, user:profiles(id, full_name, role)')
        .eq('project_id', id),
      supabase
        .from('project_applications')
        .select(
          'id, applicant_id, cover_letter, status, created_at, applicant:profiles!project_applications_applicant_id_fkey(id, full_name, specialization)'
        )
        .eq('project_id', id)
        .order('created_at', { ascending: false }),
      supabase
        .from('project_applications')
        .select('status')
        .eq('project_id', id)
        .eq('applicant_id', user.id)
        .maybeSingle(),
    ]);

  const normalizedMembers = (memberRows ?? []).map((m: Record<string, unknown>) => ({
    id: m.id as string,
    role: m.role as string,
    user: (Array.isArray(m.user) ? m.user[0] : m.user) as {
      id: string;
      full_name: string;
      role: string;
    },
  }));

  const normalizedApps = (appRows ?? []).map((a: Record<string, unknown>) => ({
    id: a.id as string,
    applicant_id: a.applicant_id as string,
    cover_letter: a.cover_letter as string,
    status: a.status as string,
    created_at: a.created_at as string,
    applicant: (Array.isArray(a.applicant)
      ? a.applicant[0]
      : a.applicant) as {
      id: string;
      full_name: string;
      specialization: string | null;
    },
  }));

  return (
    <AppShell profile={profile}>
      <ProjectDetailClient
        project={project as unknown as Project}
        currentUserId={user.id}
        currentUserName={profile.full_name}
        members={normalizedMembers}
        initialApplications={normalizedApps}
        myApplicationStatus={myApp?.status ?? null}
      />
    </AppShell>
  );
}
