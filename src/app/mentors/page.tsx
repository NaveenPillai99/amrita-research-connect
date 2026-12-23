import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { requireVerifiedMember } from '@/lib/auth/session';
import { AppShell } from '@/components/layout/AppShell';
import { MentorsClient } from '@/components/mentors/MentorsClient';
import type { Profile } from '@/types/database';

export default async function MentorsPage({
  searchParams,
}: {
  searchParams: Promise<{ faculty?: string }>;
}) {
  const { faculty: preselectedFacultyId } = await searchParams;
  const { user, profile } = await requireVerifiedMember();
  if (!profile) redirect('/onboarding');

  const supabase = await createClient();
  const [{ data: facultyRows }, { data: reqRows }] = await Promise.all([
    supabase
      .from('profiles')
      .select('*, campus:campuses(*), department:departments(*)')
      .eq('role', 'faculty')
      .eq('is_suspended', false)
      .order('is_faculty_verified', { ascending: false }),
    supabase
      .from('mentorship_requests')
      .select(
        `
        *,
        student:profiles!mentorship_requests_student_id_fkey(id, full_name),
        faculty:profiles!mentorship_requests_faculty_id_fkey(id, full_name)
      `
      )
      .or(`student_id.eq.${user.id},faculty_id.eq.${user.id}`)
      .order('created_at', { ascending: false }),
  ]);

  return (
    <AppShell profile={profile}>
      <MentorsClient
        currentUser={profile}
        facultyProfiles={(facultyRows ?? []) as unknown as Profile[]}
        initialRequests={(reqRows ?? []) as unknown as never[]}
        preselectedFacultyId={preselectedFacultyId ?? null}
      />
    </AppShell>
  );
}
