import { createClient } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/auth/session';
import { AppShell } from '@/components/layout/AppShell';
import { AdminClient } from '@/components/admin/AdminClient';
import type { Campus, Department, Profile } from '@/types/database';

export default async function AdminPage() {
  const { user, profile } = await requireAdmin();
  const supabase = await createClient();

  const [
    { count: usersCount },
    { count: projectsCount },
    { count: connectionsCount },
    { count: discussionsCount },
    { data: users },
    { data: reports },
    { data: campuses },
    { data: departments },
    { data: auditLogs },
  ] = await Promise.all([
    supabase.from('profiles').select('*', { count: 'exact', head: true }),
    supabase.from('projects').select('*', { count: 'exact', head: true }),
    supabase
      .from('connections')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'accepted'),
    supabase.from('discussions').select('*', { count: 'exact', head: true }),
    supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('reports')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50),
    supabase.from('campuses').select('*').order('name'),
    supabase.from('departments').select('*').order('name'),
    supabase
      .from('audit_logs')
      .select('id, action, target_type, created_at, actor:profiles(full_name)')
      .order('created_at', { ascending: false })
      .limit(30),
  ]);

  return (
    <AppShell profile={profile}>
      <AdminClient
        adminId={user.id}
        stats={{
          usersCount: usersCount ?? 0,
          projectsCount: projectsCount ?? 0,
          connectionsCount: connectionsCount ?? 0,
          discussionsCount: discussionsCount ?? 0,
        }}
        initialUsers={(users ?? []) as Profile[]}
        initialReports={(reports ?? []) as never[]}
        initialCampuses={(campuses ?? []) as Campus[]}
        initialDepartments={(departments ?? []) as Department[]}
        initialAuditLogs={(auditLogs ?? []) as unknown as never[]}
      />
    </AppShell>
  );
}
