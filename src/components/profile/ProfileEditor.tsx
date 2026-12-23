'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Check, Sparkles } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { calculateProfileCompletion } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Select, Textarea } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/providers/ToastProvider';
import type {
  AvailabilityStatus,
  Campus,
  Department,
  Profile,
  ProfileVisibility,
  ResearchInterest,
  Skill,
} from '@/types/database';

interface ProfileEditorProps {
  profile: Profile;
  campuses: Campus[];
  departments: Department[];
  allInterests: ResearchInterest[];
  allSkills: Skill[];
  mode: 'onboarding' | 'settings';
}

export function ProfileEditor({
  profile,
  campuses,
  departments,
  allInterests,
  allSkills,
  mode,
}: ProfileEditorProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState(profile.full_name ?? '');
  const [campusId, setCampusId] = useState(profile.campus_id ?? '');
  const [departmentId, setDepartmentId] = useState(profile.department_id ?? '');
  const [degree, setDegree] = useState(profile.degree ?? '');
  const [specialization, setSpecialization] = useState(
    profile.specialization ?? ''
  );
  const [academicYear, setAcademicYear] = useState(profile.academic_year ?? '');
  const [bio, setBio] = useState(profile.bio ?? '');
  const [researchExperience, setResearchExperience] = useState(
    profile.research_experience ?? ''
  );
  const [publicationsSummary, setPublicationsSummary] = useState(
    profile.publications_summary ?? ''
  );
  const [ongoingProjectsSummary, setOngoingProjectsSummary] = useState(
    profile.ongoing_projects_summary ?? ''
  );
  const [githubUrl, setGithubUrl] = useState(profile.github_url ?? '');
  const [linkedinUrl, setLinkedinUrl] = useState(profile.linkedin_url ?? '');
  const [scholarUrl, setScholarUrl] = useState(profile.scholar_url ?? '');
  const [orcidUrl, setOrcidUrl] = useState(profile.orcid_url ?? '');
  const [availability, setAvailability] = useState<AvailabilityStatus>(
    profile.availability_status ?? 'available'
  );
  const [mentorshipAvailable, setMentorshipAvailable] = useState(
    profile.mentorship_available ?? false
  );
  const [mentorshipTopics, setMentorshipTopics] = useState(
    profile.mentorship_topics ?? ''
  );
  const [visibility, setVisibility] = useState<ProfileVisibility>(
    profile.privacy_profile_visibility ?? 'verified_members'
  );
  const [showEmail, setShowEmail] = useState(profile.privacy_show_email ?? false);

  const [selectedInterests, setSelectedInterests] = useState<string[]>(
    (profile.interests ?? []).map((i) => i.id)
  );
  const [selectedSkills, setSelectedSkills] = useState<string[]>(
    (profile.skills ?? []).map((s) => s.id)
  );

  const toggleItem = (
    id: string,
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const completion = calculateProfileCompletion({
    full_name: fullName,
    campus_id: campusId || null,
    department_id: departmentId || null,
    degree,
    specialization,
    academic_year: academicYear,
    bio,
    research_experience: researchExperience,
    github_url: githubUrl,
    linkedin_url: linkedinUrl,
    scholar_url: scholarUrl,
    orcid_url: orcidUrl,
    interestsCount: selectedInterests.length,
    skillsCount: selectedSkills.length,
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const supabase = createClient();

      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          full_name: fullName.trim(),
          campus_id: campusId || null,
          department_id: departmentId || null,
          degree: degree.trim() || null,
          specialization: specialization.trim() || null,
          academic_year: academicYear.trim() || null,
          bio: bio.trim() || null,
          research_experience: researchExperience.trim() || null,
          publications_summary: publicationsSummary.trim() || null,
          ongoing_projects_summary: ongoingProjectsSummary.trim() || null,
          github_url: githubUrl.trim() || null,
          linkedin_url: linkedinUrl.trim() || null,
          scholar_url: scholarUrl.trim() || null,
          orcid_url: orcidUrl.trim() || null,
          availability_status: availability,
          mentorship_available: mentorshipAvailable,
          mentorship_topics: mentorshipTopics.trim() || null,
          privacy_profile_visibility: visibility,
          privacy_show_email: showEmail,
          onboarding_completed: true,
          profile_completion: completion,
        })
        .eq('id', profile.id);

      if (profileError) {
        toast(profileError.message, 'error');
        return;
      }

      // Sync interests & skills
      await supabase.from('user_interests').delete().eq('user_id', profile.id);
      if (selectedInterests.length > 0) {
        await supabase.from('user_interests').insert(
          selectedInterests.map((interest_id) => ({
            user_id: profile.id,
            interest_id,
          }))
        );
      }

      await supabase.from('user_skills').delete().eq('user_id', profile.id);
      if (selectedSkills.length > 0) {
        await supabase.from('user_skills').insert(
          selectedSkills.map((skill_id) => ({
            user_id: profile.id,
            skill_id,
            proficiency: 'intermediate',
          }))
        );
      }

      // Trigger semantic embedding sync
      await fetch('/api/embeddings/sync', { method: 'POST' });

      toast(
        mode === 'onboarding'
          ? 'Profile setup complete! Welcome to Amrita Research Connect.'
          : 'Profile updated successfully.',
        'success'
      );

      if (mode === 'onboarding') {
        router.push('/dashboard');
      } else {
        router.refresh();
      }
    } catch {
      toast('Failed to save profile changes.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Completion Bar */}
      <Card>
        <CardContent className="pt-5">
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="font-medium flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-maroon" />
              Profile Completion
            </span>
            <span className="font-semibold text-maroon">{completion}%</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
            <div
              className="h-full bg-maroon transition-all duration-300"
              style={{ width: `${completion}%` }}
            />
          </div>
        </CardContent>
      </Card>

      {/* Academic Identity */}
      <Card>
        <CardHeader>
          <CardTitle>Academic Identity</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium mb-1">Full Name</label>
            <Input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Campus</label>
            <Select
              value={campusId}
              onChange={(e) => setCampusId(e.target.value)}
            >
              <option value="">Select campus</option>
              {campuses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.city})
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Department</label>
            <Select
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
            >
              <option value="">Select department</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.code})
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              Degree / Title
            </label>
            <Input
              placeholder="e.g., B.Tech, M.Tech, Ph.D."
              value={degree}
              onChange={(e) => setDegree(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              Specialization
            </label>
            <Input
              placeholder="e.g., Artificial Intelligence & NLP"
              value={specialization}
              onChange={(e) => setSpecialization(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              Academic Year / Designation
            </label>
            <Input
              placeholder="e.g., 3rd Year or Associate Professor"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Research Biography & Experience */}
      <Card>
        <CardHeader>
          <CardTitle>Research Biography &amp; Output</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Biography</label>
            <Textarea
              placeholder="Describe your research focus, goals, and what kind of collaborators you are looking for..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              Research Experience
            </label>
            <Textarea
              placeholder="Labs, internships, assistantships, or independent research..."
              value={researchExperience}
              onChange={(e) => setResearchExperience(e.target.value)}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium mb-1">
                Publications Summary
              </label>
              <Textarea
                placeholder="Papers, workshops, or preprints..."
                value={publicationsSummary}
                onChange={(e) => setPublicationsSummary(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Ongoing Projects
              </label>
              <Textarea
                placeholder="Current studies or prototypes..."
                value={ongoingProjectsSummary}
                onChange={(e) => setOngoingProjectsSummary(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Interests & Skills */}
      <Card>
        <CardHeader>
          <CardTitle>Research Interests &amp; Technical Skills</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div>
            <label className="block text-xs font-medium mb-2">
              Research Interests ({selectedInterests.length} selected)
            </label>
            <div className="flex flex-wrap gap-2">
              {allInterests.map((interest) => {
                const active = selectedInterests.includes(interest.id);
                return (
                  <button
                    key={interest.id}
                    type="button"
                    onClick={() =>
                      toggleItem(
                        interest.id,
                        selectedInterests,
                        setSelectedInterests
                      )
                    }
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-maroon text-white border-maroon'
                        : 'bg-card text-foreground border-border hover:bg-muted'
                    }`}
                  >
                    {active && <Check className="h-3 w-3" />}
                    {interest.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-2">
              Technical Skills ({selectedSkills.length} selected)
            </label>
            <div className="flex flex-wrap gap-2">
              {allSkills.map((skill) => {
                const active = selectedSkills.includes(skill.id);
                return (
                  <button
                    key={skill.id}
                    type="button"
                    onClick={() =>
                      toggleItem(skill.id, selectedSkills, setSelectedSkills)
                    }
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-maroon-soft text-maroon border-maroon-border'
                        : 'bg-card text-foreground border-border hover:bg-muted'
                    }`}
                  >
                    {active && <Check className="h-3 w-3" />}
                    {skill.name}
                  </button>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* External Academic Links */}
      <Card>
        <CardHeader>
          <CardTitle>Academic &amp; Developer Links</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium mb-1">GitHub URL</label>
            <Input
              type="url"
              placeholder="https://github.com/username"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              LinkedIn URL
            </label>
            <Input
              type="url"
              placeholder="https://linkedin.com/in/username"
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              Google Scholar URL
            </label>
            <Input
              type="url"
              placeholder="https://scholar.google.com/citations?user=..."
              value={scholarUrl}
              onChange={(e) => setScholarUrl(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">ORCID URL</label>
            <Input
              type="url"
              placeholder="https://orcid.org/0000-0000-0000-0000"
              value={orcidUrl}
              onChange={(e) => setOrcidUrl(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Availability & Privacy */}
      <Card>
        <CardHeader>
          <CardTitle>Availability &amp; Privacy</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium mb-1">
              Collaboration Availability
            </label>
            <Select
              value={availability}
              onChange={(e) =>
                setAvailability(e.target.value as AvailabilityStatus)
              }
            >
              <option value="available">Available for Collaboration</option>
              <option value="open_to_mentoring">Open to Mentoring</option>
              <option value="busy">Currently Busy</option>
              <option value="unavailable">Unavailable</option>
            </Select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              Profile Visibility
            </label>
            <Select
              value={visibility}
              onChange={(e) =>
                setVisibility(e.target.value as ProfileVisibility)
              }
            >
              <option value="verified_members">
                All Verified Amrita Members
              </option>
              <option value="campus_only">My Campus Only</option>
              <option value="private">Private (Only Me)</option>
            </Select>
          </div>

          {profile.role === 'faculty' && (
            <div className="sm:col-span-2 space-y-3 pt-2 border-t border-border">
              <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={mentorshipAvailable}
                  onChange={(e) => setMentorshipAvailable(e.target.checked)}
                  className="rounded border-border text-maroon"
                />
                Available for Faculty Mentorship Requests
              </label>
              {mentorshipAvailable && (
                <Input
                  placeholder="Mentorship topics (e.g., Multilingual NLP, Medical Imaging)"
                  value={mentorshipTopics}
                  onChange={(e) => setMentorshipTopics(e.target.value)}
                />
              )}
            </div>
          )}

          <div className="sm:col-span-2">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={showEmail}
                onChange={(e) => setShowEmail(e.target.checked)}
                className="rounded border-border text-maroon"
              />
              Display my university email address on my profile
            </label>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" size="lg" disabled={saving}>
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          {mode === 'onboarding' ? 'Complete Setup & Continue' : 'Save Changes'}
        </Button>
      </div>
    </form>
  );
}
