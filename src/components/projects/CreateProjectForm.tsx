'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input, Select, Textarea } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/providers/ToastProvider';
import type { Campus, Department, Profile } from '@/types/database';

export function CreateProjectForm({
  ownerId,
  campuses,
  departments,
  facultyList,
}: {
  ownerId: string;
  campuses: Campus[];
  departments: Department[];
  facultyList: Pick<Profile, 'id' | 'full_name'>[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState('');
  const [researchDomain, setResearchDomain] = useState('');
  const [description, setDescription] = useState('');
  const [problemStatement, setProblemStatement] = useState('');
  const [objectives, setObjectives] = useState('');
  const [skillsInput, setSkillsInput] = useState('');
  const [teamSize, setTeamSize] = useState(4);
  const [deadline, setDeadline] = useState('');
  const [campusId, setCampusId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [mentorId, setMentorId] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const requiredSkills = skillsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (requiredSkills.length === 0) {
      toast('Please specify at least one required technical skill.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('projects')
        .insert({
          owner_id: ownerId,
          mentor_id: mentorId || null,
          title: title.trim(),
          research_domain: researchDomain.trim(),
          description: description.trim(),
          problem_statement: problemStatement.trim(),
          objectives: objectives.trim(),
          required_skills: requiredSkills,
          required_team_size: teamSize,
          application_deadline: deadline || null,
          campus_id: campusId || null,
          department_id: departmentId || null,
          status: 'recruiting',
        })
        .select('id')
        .single();

      if (error || !data) {
        toast(error?.message || 'Failed to create project.', 'error');
        return;
      }

      toast('Research project published!', 'success');
      router.push(`/projects/${data.id}`);
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Project Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">
              Project Title
            </label>
            <Input
              required
              placeholder="e.g., Indic-ABSA: Multilingual Aspect-Based Sentiment Analysis"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium mb-1">
                Research Domain
              </label>
              <Input
                required
                placeholder="e.g., Natural Language Processing"
                value={researchDomain}
                onChange={(e) => setResearchDomain(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Required Team Size
              </label>
              <Input
                type="number"
                min={1}
                max={25}
                value={teamSize}
                onChange={(e) => setTeamSize(Number(e.target.value))}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              Detailed Description
            </label>
            <Textarea
              required
              placeholder="Overview of the research project, expected outcomes, and collaboration scope..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              Problem Statement
            </label>
            <Textarea
              required
              placeholder="What gap or research problem does this project address?"
              value={problemStatement}
              onChange={(e) => setProblemStatement(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              Research Objectives
            </label>
            <Textarea
              required
              placeholder="Key deliverables, experiments, or paper targets..."
              value={objectives}
              onChange={(e) => setObjectives(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              Required Technical Skills (comma-separated)
            </label>
            <Input
              required
              placeholder="Python, PyTorch, Hugging Face Transformers, Data Annotation"
              value={skillsInput}
              onChange={(e) => setSkillsInput(e.target.value)}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium mb-1">
                Application Deadline
              </label>
              <Input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Faculty Mentor (Optional)
              </label>
              <Select
                value={mentorId}
                onChange={(e) => setMentorId(e.target.value)}
              >
                <option value="">None assigned yet</option>
                {facultyList.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.full_name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Campus</label>
              <Select
                value={campusId}
                onChange={(e) => setCampusId(e.target.value)}
              >
                <option value="">Cross-campus / Any</option>
                {campuses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Department
              </label>
              <Select
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
              >
                <option value="">Interdisciplinary / Any</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" size="lg" disabled={submitting}>
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Publish Research Project
        </Button>
      </div>
    </form>
  );
}
