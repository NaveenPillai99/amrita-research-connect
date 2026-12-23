'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Check,
  X,
  FolderKanban,
  Send,
  Users,
  Calendar,
  Flag,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { getInitials } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Textarea, Select } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/providers/ToastProvider';
import type { Project, ProjectStatus } from '@/types/database';

interface MemberRow {
  id: string;
  role: string;
  user: { id: string; full_name: string; role: string };
}

interface ApplicationRow {
  id: string;
  applicant_id: string;
  cover_letter: string;
  status: string;
  created_at: string;
  applicant: { id: string; full_name: string; specialization: string | null };
}

interface ProjectDetailClientProps {
  project: Project;
  currentUserId: string;
  currentUserName: string;
  members: MemberRow[];
  initialApplications: ApplicationRow[];
  myApplicationStatus: string | null;
}

export function ProjectDetailClient({
  project,
  currentUserId,
  currentUserName,
  members: initialMembers,
  initialApplications,
  myApplicationStatus: initialMyAppStatus,
}: ProjectDetailClientProps) {
  const { toast } = useToast();
  const [status, setStatus] = useState<ProjectStatus>(project.status);
  const [members, setMembers] = useState(initialMembers);
  const [applications, setApplications] = useState(initialApplications);
  const [myAppStatus, setMyAppStatus] = useState(initialMyAppStatus);
  const [coverLetter, setCoverLetter] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isOwnerOrMentor =
    project.owner_id === currentUserId || project.mentor_id === currentUserId;
  const isMember =
    isOwnerOrMentor || members.some((m) => m.user.id === currentUserId);

  const handleStatusChange = async (newStatus: ProjectStatus) => {
    const supabase = createClient();
    const { error } = await supabase
      .from('projects')
      .update({ status: newStatus })
      .eq('id', project.id);
    if (error) {
      toast(error.message, 'error');
      return;
    }
    setStatus(newStatus);
    toast('Project status updated.', 'success');
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (coverLetter.trim().length < 15) {
      toast('Please write at least 15 characters in your application.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from('project_applications').insert({
        project_id: project.id,
        applicant_id: currentUserId,
        cover_letter: coverLetter.trim(),
        status: 'pending',
      });
      if (error) {
        toast(error.message, 'error');
        return;
      }
      await supabase.from('notifications').insert({
        user_id: project.owner_id,
        type: 'project_application',
        title: 'New Project Application',
        body: `${currentUserName} applied to join "${project.title}".`,
        link: `/projects/${project.id}`,
      });
      setMyAppStatus('pending');
      toast('Application submitted!', 'success');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReviewApplication = async (
    app: ApplicationRow,
    decision: 'accepted' | 'rejected'
  ) => {
    const supabase = createClient();
    const { error } = await supabase
      .from('project_applications')
      .update({
        status: decision,
        reviewed_by: currentUserId,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', app.id);

    if (error) {
      toast(error.message, 'error');
      return;
    }

    if (decision === 'accepted') {
      await supabase.from('project_members').upsert(
        {
          project_id: project.id,
          user_id: app.applicant_id,
          role: 'member',
        },
        { onConflict: 'project_id,user_id' }
      );
      setMembers((prev) => [
        ...prev,
        {
          id: Math.random().toString(),
          role: 'member',
          user: {
            id: app.applicant.id,
            full_name: app.applicant.full_name,
            role: 'student',
          },
        },
      ]);
    }

    await supabase.from('notifications').insert({
      user_id: app.applicant_id,
      type: 'project_application_update',
      title: `Application ${decision === 'accepted' ? 'Accepted' : 'Declined'}`,
      body: `Your application to "${project.title}" was ${decision}.`,
      link:
        decision === 'accepted'
          ? `/workspace/${project.id}`
          : `/projects/${project.id}`,
    });

    setApplications((prev) =>
      prev.map((a) => (a.id === app.id ? { ...a, status: decision } : a))
    );
    toast(`Application ${decision}.`, decision === 'accepted' ? 'success' : 'info');
  };

  const handleReportProject = async () => {
    const reason = window.prompt('Reason for reporting this project:');
    if (!reason || reason.trim().length < 3) return;
    const supabase = createClient();
    await supabase.from('reports').insert({
      reporter_id: currentUserId,
      target_type: 'project',
      target_id: project.id,
      reason: reason.trim(),
    });
    toast('Report submitted to administrators.', 'info');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <Card>
        <CardContent className="pt-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <Badge variant="maroon">{project.research_domain}</Badge>
                <Badge
                  variant={status === 'recruiting' ? 'success' : 'outline'}
                  className="capitalize"
                >
                  {status.replace('_', ' ')}
                </Badge>
              </div>
              <h1 className="text-2xl font-bold">{project.title}</h1>
              <p className="text-xs text-muted-foreground mt-1 flex flex-wrap items-center gap-3">
                <span>Lead: {project.owner?.full_name}</span>
                {project.mentor && (
                  <span>· Mentor: {project.mentor.full_name}</span>
                )}
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" /> {members.length} /{' '}
                  {project.required_team_size} members
                </span>
                {project.application_deadline && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" /> Deadline:{' '}
                    {new Date(project.application_deadline).toLocaleDateString(
                      'en-IN'
                    )}
                  </span>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isMember && (
                <Link href={`/workspace/${project.id}`}>
                  <Button size="sm">
                    <FolderKanban className="h-4 w-4" /> Open Team Workspace
                  </Button>
                </Link>
              )}
              {isOwnerOrMentor && (
                <Select
                  className="w-36 h-8 text-xs"
                  value={status}
                  onChange={(e) =>
                    handleStatusChange(e.target.value as ProjectStatus)
                  }
                >
                  <option value="recruiting">Recruiting</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="archived">Archived</option>
                </Select>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={handleReportProject}
                title="Report project"
              >
                <Flag className="h-4 w-4 text-muted-foreground" />
              </Button>
            </div>
          </div>

          <p className="text-sm leading-relaxed">{project.description}</p>

          <div className="grid gap-4 md:grid-cols-2 pt-2 border-t border-border">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                Problem Statement
              </h3>
              <p className="text-sm whitespace-pre-line">
                {project.problem_statement}
              </p>
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                Research Objectives
              </h3>
              <p className="text-sm whitespace-pre-line">{project.objectives}</p>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
              Required Technical Skills
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {(project.required_skills ?? []).map((s) => (
                <Badge key={s}>{s}</Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Team Members */}
        <Card>
          <CardHeader>
            <CardTitle>Team Members ({members.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {members.map((m) => (
              <Link
                key={m.id}
                href={`/profile/${m.user.id}`}
                className="flex items-center justify-between rounded-xl border border-border p-2.5 hover:border-maroon/40"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-maroon-soft text-maroon text-xs font-bold">
                    {getInitials(m.user.full_name)}
                  </div>
                  <span className="text-sm font-medium">
                    {m.user.full_name}
                  </span>
                </div>
                <Badge variant="outline" className="capitalize">
                  {m.role}
                </Badge>
              </Link>
            ))}
          </CardContent>
        </Card>

        {/* Apply or Review Applications */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>
              {isOwnerOrMentor ? 'Team Applications' : 'Join This Research Team'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isOwnerOrMentor ? (
              applications.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No applications received yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {applications.map((app) => (
                    <div
                      key={app.id}
                      className="rounded-xl border border-border p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <Link
                          href={`/profile/${app.applicant.id}`}
                          className="font-semibold text-sm hover:text-maroon"
                        >
                          {app.applicant.full_name}
                        </Link>
                        <Badge
                          variant={
                            app.status === 'accepted'
                              ? 'success'
                              : app.status === 'rejected'
                              ? 'danger'
                              : 'warning'
                          }
                          className="capitalize"
                        >
                          {app.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {app.cover_letter}
                      </p>
                      {app.status === 'pending' && (
                        <div className="flex gap-2 pt-1">
                          <Button
                            size="sm"
                            onClick={() =>
                              handleReviewApplication(app, 'accepted')
                            }
                          >
                            <Check className="h-3.5 w-3.5" /> Accept
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              handleReviewApplication(app, 'rejected')
                            }
                          >
                            <X className="h-3.5 w-3.5" /> Reject
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )
            ) : isMember ? (
              <p className="text-sm text-muted-foreground">
                You are already a member of this research team. Open the team
                workspace to collaborate on tasks and milestones.
              </p>
            ) : myAppStatus ? (
              <div className="rounded-xl border border-border bg-muted/40 p-4 text-sm">
                Your application status:{' '}
                <strong className="capitalize">{myAppStatus}</strong>
              </div>
            ) : status !== 'recruiting' ? (
              <p className="text-sm text-muted-foreground">
                This project is not currently recruiting new members.
              </p>
            ) : (
              <form onSubmit={handleApply} className="space-y-3">
                <Textarea
                  required
                  placeholder="Describe your relevant research experience, technical skills, and how you would like to contribute..."
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                />
                <Button type="submit" disabled={submitting}>
                  <Send className="h-4 w-4" /> Submit Application
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
