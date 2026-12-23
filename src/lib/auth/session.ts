import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { Profile } from '@/types/database';

export async function getCurrentUserAndProfile(): Promise<{
  user: { id: string; email?: string } | null;
  profile: Profile | null;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { user: null, profile: null };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select(
      `
      *,
      campus:campuses(*),
      department:departments(*)
    `
    )
    .eq('id', user.id)
    .single();

  if (!profile) {
    return { user, profile: null };
  }

  const [{ data: interestRows }, { data: skillRows }] = await Promise.all([
    supabase
      .from('user_interests')
      .select('interest:research_interests(*)')
      .eq('user_id', user.id),
    supabase
      .from('user_skills')
      .select('proficiency, skill:skills(*)')
      .eq('user_id', user.id),
  ]);

  const enriched: Profile = {
    ...(profile as Profile),
    interests: (interestRows ?? [])
      .map((r: { interest: unknown }) => r.interest)
      .filter(Boolean) as Profile['interests'],
    skills: ((skillRows ?? []) as unknown as Array<{
      proficiency: string;
      skill: Record<string, unknown> | Record<string, unknown>[] | null;
    }>)
      .map((r) => {
        const s = Array.isArray(r.skill) ? r.skill[0] : r.skill;
        return s ? { ...s, proficiency: r.proficiency } : null;
      })
      .filter(Boolean) as Profile['skills'],
  };

  return { user, profile: enriched };
}

export async function requireVerifiedMember() {
  const { user, profile } = await getCurrentUserAndProfile();
  if (!user) redirect('/login');
  if (profile?.is_suspended) redirect('/login?error=suspended');
  return { user, profile };
}

export async function requireAdmin() {
  const { user, profile } = await requireVerifiedMember();
  if (profile?.role !== 'admin') {
    redirect('/dashboard');
  }
  return { user, profile };
}
