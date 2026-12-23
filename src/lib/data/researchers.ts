import { createClient } from '@/lib/supabase/server';
import type { Profile } from '@/types/database';

export async function fetchEnrichedProfiles(options?: {
  excludeUserId?: string;
  limit?: number;
}): Promise<Profile[]> {
  const supabase = await createClient();

  let query = supabase
    .from('profiles')
    .select(
      `
      *,
      campus:campuses(*),
      department:departments(*)
    `
    )
    .eq('is_suspended', false)
    .order('updated_at', { ascending: false });

  if (options?.excludeUserId) {
    query = query.neq('id', options.excludeUserId);
  }
  if (options?.limit) {
    query = query.limit(options.limit);
  }

  const { data: profiles } = await query;
  if (!profiles || profiles.length === 0) return [];

  const ids = profiles.map((p) => p.id);

  const [{ data: interestRows }, { data: skillRows }] = await Promise.all([
    supabase
      .from('user_interests')
      .select('user_id, interest:research_interests(*)')
      .in('user_id', ids),
    supabase
      .from('user_skills')
      .select('user_id, proficiency, skill:skills(*)')
      .in('user_id', ids),
  ]);

  const interestsByUser = new Map<string, Profile['interests']>();
  for (const row of interestRows ?? []) {
    const r = row as { user_id: string; interest: unknown };
    if (!r.interest) continue;
    const list = interestsByUser.get(r.user_id) ?? [];
    list.push(r.interest as NonNullable<Profile['interests']>[number]);
    interestsByUser.set(r.user_id, list);
  }

  const skillsByUser = new Map<string, Profile['skills']>();
  for (const row of (skillRows ?? []) as unknown as Array<{
    user_id: string;
    proficiency: string;
    skill: Record<string, unknown> | Record<string, unknown>[] | null;
  }>) {
    const s = Array.isArray(row.skill) ? row.skill[0] : row.skill;
    if (!s) continue;
    const list = skillsByUser.get(row.user_id) ?? [];
    list.push({
      ...(s as unknown as NonNullable<Profile['skills']>[number]),
      proficiency: row.proficiency,
    });
    skillsByUser.set(row.user_id, list);
  }

  return profiles.map((p) => ({
    ...(p as Profile),
    interests: interestsByUser.get(p.id) ?? [],
    skills: skillsByUser.get(p.id) ?? [],
  }));
}

export async function fetchEnrichedProfileById(
  userId: string
): Promise<Profile | null> {
  const supabase = await createClient();
  const { data: profile } = await supabase
    .from('profiles')
    .select(
      `
      *,
      campus:campuses(*),
      department:departments(*)
    `
    )
    .eq('id', userId)
    .single();

  if (!profile) return null;

  const [{ data: interestRows }, { data: skillRows }] = await Promise.all([
    supabase
      .from('user_interests')
      .select('interest:research_interests(*)')
      .eq('user_id', userId),
    supabase
      .from('user_skills')
      .select('proficiency, skill:skills(*)')
      .eq('user_id', userId),
  ]);

  return {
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
}
