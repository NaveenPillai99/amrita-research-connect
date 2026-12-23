import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { requireVerifiedMember } from '@/lib/auth/session';
import { ProfileEditor } from '@/components/profile/ProfileEditor';
import type { Campus, Department, ResearchInterest, Skill } from '@/types/database';

export default async function OnboardingPage() {
  const { profile } = await requireVerifiedMember();
  if (!profile) redirect('/login');

  const supabase = await createClient();
  const [
    { data: campuses },
    { data: departments },
    { data: interests },
    { data: skills },
  ] = await Promise.all([
    supabase.from('campuses').select('*').eq('is_active', true).order('name'),
    supabase.from('departments').select('*').eq('is_active', true).order('name'),
    supabase.from('research_interests').select('*').order('name'),
    supabase.from('skills').select('*').order('name'),
  ]);

  return (
    <div className="min-h-screen bg-background py-10 px-4">
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-maroon">
            Step 1 of 1 · Researcher Onboarding
          </span>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            Set up your academic research profile
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Your interests, skills, and biography power AI collaborator
            recommendations across Amrita campuses.
          </p>
        </div>

        <ProfileEditor
          profile={profile}
          campuses={(campuses ?? []) as Campus[]}
          departments={(departments ?? []) as Department[]}
          allInterests={(interests ?? []) as ResearchInterest[]}
          allSkills={(skills ?? []) as Skill[]}
          mode="onboarding"
        />
      </div>
    </div>
  );
}
