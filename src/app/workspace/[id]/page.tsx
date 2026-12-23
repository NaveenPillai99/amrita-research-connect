import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { requireVerifiedMember } from '@/lib/auth/session';
import { AppShell } from '@/components/layout/AppShell';
import { WorkspaceClient } from '@/components/workspace/WorkspaceClient';
import type {
  Milestone,
  Project,
  ProjectResource,
  Task,
} from '@/types/database';

export default async function WorkspacePage({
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
    .select('*')
    .eq('id', id)
    .single();

  if (!project) notFound();

  const { data: memberRows } = await supabase
    .from('project_members')
    .select('id, role, user:profiles(id, full_name)')
    .eq('project_id', id);

  const normalizedMembers = (memberRows ?? []).map((m: Record<string, unknown>) => ({
    id: m.id as string,
    role: m.role as string,
    user: (Array.isArray(m.user) ? m.user[0] : m.user) as {
      id: string;
      full_name: string;
    },
  }));

  const isAuthorized =
    project.owner_id === user.id ||
    project.mentor_id === user.id ||
    profile.role === 'admin' ||
    normalizedMembers.some((m) => m.user.id === user.id);

  if (!isAuthorized) {
    redirect(`/projects/${id}`);
  }

  const [
    { data: tasks },
    { data: milestones },
    { data: resources },
    { data: conv },
  ] = await Promise.all([
    supabase
      .from('tasks')
      .select('*, assignee:profiles!tasks_assignee_id_fkey(id, full_name)')
      .eq('project_id', id)
      .order('created_at', { ascending: true }),
    supabase
      .from('milestones')
      .select('*')
      .eq('project_id', id)
      .order('target_date', { ascending: true }),
    supabase
      .from('project_resources')
      .select('*')
      .eq('project_id', id)
      .order('created_at', { ascending: false }),
    supabase
      .from('conversations')
      .select('id')
      .eq('project_id', id)
      .maybeSingle(),
  ]);

  return (
    <AppShell profile={profile}>
      <WorkspaceClient
        project={project as Project}
        currentUserId={user.id}
        conversationId={conv?.id ?? null}
        members={normalizedMembers}
        initialTasks={(tasks ?? []) as unknown as Task[]}
        initialMilestones={(milestones ?? []) as Milestone[]}
        initialResources={(resources ?? []) as ProjectResource[]}
      />
    </AppShell>
  );
}
