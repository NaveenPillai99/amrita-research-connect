'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Plus,
  CheckCircle2,
  Circle,
  FileText,
  Link2,
  MessageSquare,
  Upload,
  Trash2,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input, Select, Textarea } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/providers/ToastProvider';
import type {
  Milestone,
  Project,
  ProjectResource,
  Task,
  TaskPriority,
  TaskStatus,
} from '@/types/database';

interface WorkspaceMember {
  id: string;
  role: string;
  user: { id: string; full_name: string };
}

interface WorkspaceClientProps {
  project: Project;
  currentUserId: string;
  conversationId: string | null;
  members: WorkspaceMember[];
  initialTasks: Task[];
  initialMilestones: Milestone[];
  initialResources: ProjectResource[];
}

export function WorkspaceClient({
  project,
  currentUserId,
  conversationId,
  members,
  initialTasks,
  initialMilestones,
  initialResources,
}: WorkspaceClientProps) {
  const { toast } = useToast();
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [milestones, setMilestones] = useState<Milestone[]>(initialMilestones);
  const [resources, setResources] =
    useState<ProjectResource[]>(initialResources);

  // Task form
  const [taskTitle, setTaskTitle] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('medium');
  const [taskAssignee, setTaskAssignee] = useState('');

  // Milestone form
  const [msTitle, setMsTitle] = useState('');
  const [msDate, setMsDate] = useState('');

  // Resource form
  const [resType, setResType] = useState<'note' | 'dataset' | 'paper' | 'document'>('note');
  const [resTitle, setResTitle] = useState('');
  const [resContent, setResContent] = useState('');
  const [resUrl, setResUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  const completedTasksCount = tasks.filter(
    (t) => t.status === 'completed'
  ).length;
  const progressPct =
    tasks.length > 0 ? Math.round((completedTasksCount / tasks.length) * 100) : 0;

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    const supabase = createClient();
    const { data, error } = await supabase
      .from('tasks')
      .insert({
        project_id: project.id,
        title: taskTitle.trim(),
        priority: taskPriority,
        assignee_id: taskAssignee || null,
        created_by: currentUserId,
        status: 'todo',
      })
      .select('*, assignee:profiles!tasks_assignee_id_fkey(id, full_name)')
      .single();

    if (error || !data) {
      toast(error?.message || 'Failed to add task.', 'error');
      return;
    }

    if (taskAssignee && taskAssignee !== currentUserId) {
      await supabase.from('notifications').insert({
        user_id: taskAssignee,
        type: 'task_assigned',
        title: 'New Task Assigned',
        body: `You were assigned "${taskTitle.trim()}" in ${project.title}.`,
        link: `/workspace/${project.id}`,
      });
    }

    setTasks((prev) => [...prev, data as unknown as Task]);
    setTaskTitle('');
    toast('Task added.', 'success');
  };

  const handleMoveTask = async (taskId: string, nextStatus: TaskStatus) => {
    const supabase = createClient();
    const { error } = await supabase
      .from('tasks')
      .update({ status: nextStatus })
      .eq('id', taskId);
    if (error) {
      toast(error.message, 'error');
      return;
    }
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: nextStatus } : t))
    );
  };

  const handleDeleteTask = async (taskId: string) => {
    const supabase = createClient();
    await supabase.from('tasks').delete().eq('id', taskId);
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
  };

  const handleAddMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msTitle.trim()) return;
    const supabase = createClient();
    const { data, error } = await supabase
      .from('milestones')
      .insert({
        project_id: project.id,
        title: msTitle.trim(),
        target_date: msDate || null,
        created_by: currentUserId,
      })
      .select('*')
      .single();
    if (error || !data) {
      toast(error?.message || 'Failed to add milestone.', 'error');
      return;
    }
    setMilestones((prev) => [...prev, data as Milestone]);
    setMsTitle('');
    setMsDate('');
    toast('Milestone created.', 'success');
  };

  const toggleMilestone = async (ms: Milestone) => {
    const supabase = createClient();
    const next = !ms.is_completed;
    await supabase
      .from('milestones')
      .update({
        is_completed: next,
        completed_at: next ? new Date().toISOString() : null,
      })
      .eq('id', ms.id);
    setMilestones((prev) =>
      prev.map((m) => (m.id === ms.id ? { ...m, is_completed: next } : m))
    );
  };

  const handleAddResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resTitle.trim()) return;
    const supabase = createClient();
    const { data, error } = await supabase
      .from('project_resources')
      .insert({
        project_id: project.id,
        uploaded_by: currentUserId,
        resource_type: resType,
        title: resTitle.trim(),
        content: resContent.trim() || null,
        url: resUrl.trim() || null,
      })
      .select('*')
      .single();
    if (error || !data) {
      toast(error?.message || 'Failed to save resource.', 'error');
      return;
    }
    setResources((prev) => [data as ProjectResource, ...prev]);
    setResTitle('');
    setResContent('');
    setResUrl('');
    toast('Resource added to workspace.', 'success');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast('Maximum file size is 10 MB.', 'error');
      return;
    }
    setUploading(true);
    try {
      const supabase = createClient();
      const path = `${project.id}/${Date.now()}-${file.name}`;
      const { error: uploadError } = await supabase.storage
        .from('workspace-files')
        .upload(path, file);

      if (uploadError) {
        toast(uploadError.message, 'error');
        return;
      }

      const { data: resRow, error: dbError } = await supabase
        .from('project_resources')
        .insert({
          project_id: project.id,
          uploaded_by: currentUserId,
          resource_type: 'document',
          title: file.name,
          file_path: path,
        })
        .select('*')
        .single();

      if (dbError || !resRow) {
        toast('File uploaded, but metadata failed to save.', 'error');
        return;
      }
      setResources((prev) => [resRow as ProjectResource, ...prev]);
      toast('Document uploaded!', 'success');
    } finally {
      setUploading(false);
    }
  };

  const columns: { key: TaskStatus; label: string }[] = [
    { key: 'todo', label: 'To Do' },
    { key: 'in_progress', label: 'In Progress' },
    { key: 'completed', label: 'Completed' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-maroon">
            Private Research Workspace
          </span>
          <h1 className="text-2xl font-bold tracking-tight">{project.title}</h1>
        </div>
        <div className="flex items-center gap-2">
          {conversationId && (
            <Link href={`/messages?c=${conversationId}`}>
              <Button size="sm" variant="outline">
                <MessageSquare className="h-4 w-4" /> Team Discussion
              </Button>
            </Link>
          )}
          <Link href={`/projects/${project.id}`}>
            <Button size="sm" variant="ghost">
              Project Overview
            </Button>
          </Link>
        </div>
      </div>

      {/* Progress & Team */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardContent className="pt-5">
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="font-medium">Research Task Progress</span>
              <span className="font-semibold text-maroon">
                {completedTasksCount} / {tasks.length} completed ({progressPct}%)
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-maroon transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
              Team ({members.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {members.map((m) => (
                <Badge key={m.id} variant="outline">
                  {m.user.full_name}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Kanban Board */}
      <Card>
        <CardHeader>
          <CardTitle>Kanban Task Board</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            onSubmit={handleAddTask}
            className="grid gap-2 sm:grid-cols-4"
          >
            <Input
              className="sm:col-span-2"
              placeholder="New task title..."
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
            />
            <Select
              value={taskAssignee}
              onChange={(e) => setTaskAssignee(e.target.value)}
            >
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m.user.id} value={m.user.id}>
                  {m.user.full_name}
                </option>
              ))}
            </Select>
            <div className="flex gap-2">
              <Select
                value={taskPriority}
                onChange={(e) =>
                  setTaskPriority(e.target.value as TaskPriority)
                }
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </Select>
              <Button type="submit" size="sm" className="shrink-0">
                <Plus className="h-4 w-4" /> Add
              </Button>
            </div>
          </form>

          <div className="grid gap-4 md:grid-cols-3">
            {columns.map((col) => {
              const colTasks = tasks.filter((t) => t.status === col.key);
              return (
                <div
                  key={col.key}
                  className="rounded-xl border border-border bg-muted/40 p-3 space-y-2.5"
                >
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      {col.label}
                    </span>
                    <Badge variant="default">{colTasks.length}</Badge>
                  </div>
                  {colTasks.map((t) => (
                    <div
                      key={t.id}
                      className="rounded-xl border border-border bg-card p-3 space-y-2 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium">{t.title}</p>
                        <button
                          type="button"
                          onClick={() => handleDeleteTask(t.id)}
                          className="text-muted-foreground hover:text-red-600 cursor-pointer"
                          aria-label="Delete task"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <Badge
                          variant={
                            t.priority === 'high' ? 'danger' : 'outline'
                          }
                          className="capitalize"
                        >
                          {t.priority}
                        </Badge>
                        {t.assignee && <span>{t.assignee.full_name}</span>}
                      </div>
                      <Select
                        className="h-8 text-xs"
                        value={t.status}
                        onChange={(e) =>
                          handleMoveTask(t.id, e.target.value as TaskStatus)
                        }
                      >
                        <option value="todo">To Do</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                      </Select>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Milestones & Shared Resources */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Project Milestones</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleAddMilestone} className="flex gap-2">
              <Input
                placeholder="Milestone title..."
                value={msTitle}
                onChange={(e) => setMsTitle(e.target.value)}
              />
              <Input
                type="date"
                className="w-36"
                value={msDate}
                onChange={(e) => setMsDate(e.target.value)}
              />
              <Button type="submit" size="sm">
                Add
              </Button>
            </form>

            <div className="space-y-2">
              {milestones.map((ms) => (
                <button
                  key={ms.id}
                  type="button"
                  onClick={() => toggleMilestone(ms)}
                  className="w-full flex items-center justify-between rounded-xl border border-border p-3 text-left hover:bg-muted/50 cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 text-sm">
                    {ms.is_completed ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Circle className="h-4 w-4 text-muted-foreground" />
                    )}
                    <span
                      className={
                        ms.is_completed
                          ? 'line-through text-muted-foreground'
                          : 'font-medium'
                      }
                    >
                      {ms.title}
                    </span>
                  </span>
                  {ms.target_date && (
                    <span className="text-xs text-muted-foreground">
                      {new Date(ms.target_date).toLocaleDateString('en-IN')}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Notes, Datasets, Papers &amp; Documents</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleAddResource} className="space-y-2">
              <div className="flex gap-2">
                <Select
                  className="w-36"
                  value={resType}
                  onChange={(e) =>
                    setResType(
                      e.target.value as 'note' | 'dataset' | 'paper' | 'document'
                    )
                  }
                >
                  <option value="note">Research Note</option>
                  <option value="dataset">Dataset Link</option>
                  <option value="paper">Paper Link</option>
                </Select>
                <Input
                  placeholder="Title..."
                  value={resTitle}
                  onChange={(e) => setResTitle(e.target.value)}
                />
              </div>
              {resType === 'note' ? (
                <Textarea
                  placeholder="Write shared research notes..."
                  value={resContent}
                  onChange={(e) => setResContent(e.target.value)}
                />
              ) : (
                <Input
                  type="url"
                  placeholder="https://..."
                  value={resUrl}
                  onChange={(e) => setResUrl(e.target.value)}
                />
              )}
              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-1.5 text-xs font-medium cursor-pointer hover:bg-muted">
                  <Upload className="h-3.5 w-3.5" />
                  {uploading ? 'Uploading...' : 'Upload Document'}
                  <input
                    type="file"
                    className="hidden"
                    disabled={uploading}
                    onChange={handleFileUpload}
                  />
                </label>
                <Button type="submit" size="sm">
                  Save Resource
                </Button>
              </div>
            </form>

            <div className="space-y-2 max-h-72 overflow-y-auto">
              {resources.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl border border-border p-3 text-sm space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium flex items-center gap-1.5">
                      {r.resource_type === 'note' ||
                      r.resource_type === 'document' ? (
                        <FileText className="h-3.5 w-3.5 text-maroon" />
                      ) : (
                        <Link2 className="h-3.5 w-3.5 text-maroon" />
                      )}
                      {r.title}
                    </span>
                    <Badge variant="outline" className="capitalize">
                      {r.resource_type}
                    </Badge>
                  </div>
                  {r.content && (
                    <p className="text-xs text-muted-foreground whitespace-pre-line">
                      {r.content}
                    </p>
                  )}
                  {r.url && (
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-maroon hover:underline block truncate"
                    >
                      {r.url}
                    </a>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
