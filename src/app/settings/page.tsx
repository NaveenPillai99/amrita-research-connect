import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { requireVerifiedMember } from '@/lib/auth/session';
import { AppShell } from '@/components/layout/AppShell';
import { ProfileEditor } from '@/components/profile/ProfileEditor';
import { DeleteAccountButton } from '@/components/settings/DeleteAccountButton';
import type { Campus, Department, ResearchInterest, Skill } from '@/types/database';

export default async function SettingsPage() {
  const { profile } = await requireVerifiedMember();
  if (!profile) redirect('/onboarding');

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
    <AppShell profile={profile}>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Account &amp; Profile Settings
          </h1>
          <p className="text-sm text-muted-foreground">
            Update your research profile, academic links, availability, and
            privacy controls.
          </p>
        </div>

        <ProfileEditor
          profile={profile}
          campuses={(campuses ?? []) as Campus[]}
          departments={(departments ?? []) as Department[]}
          allInterests={(interests ?? []) as ResearchInterest[]}
          allSkills={(skills ?? []) as Skill[]}
          mode="settings"
        />

        <DeleteAccountButton />
      </div>
    </AppShell>
  );
}
