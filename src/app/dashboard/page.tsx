import { redirect } from 'next/navigation';
import Link from 'next/link';
import {
  Plus,
  Compass,
  GraduationCap,
  Sparkles,
  FolderKanban,
  Users,
  Bell,
  CheckSquare,
  CalendarClock,
  MessageSquare,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { requireVerifiedMember } from '@/lib/auth/session';
import { fetchEnrichedProfiles } from '@/lib/data/researchers';
import { computeKeywordMatch } from '@/lib/ai/matching';
import { formatRelativeDate, getInitials } from '@/lib/utils';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default async function DashboardPage() {
  const { user, profile } = await requireVerifiedMember();
  if (!profile) redirect('/onboarding');

  const supabase = await createClient();

  const [
    candidates,
    { data: recruitingProjects },
    { data: myMemberships },
    { data: pendingConns },
    { data: assignedTasks },
    { data: notifications },
    { data: recentMessages },
  ] = await Promise.all([
    fetchEnrichedProfiles({ excludeUserId: user.id, limit: 25 }),
    supabase
      .from('projects')
      .select('id, title, research_domain, status, application_deadline')
      .eq('status', 'recruiting')
      .order('created_at', { ascending: false })
      .limit(4),
    supabase
      .from('project_members')
      .select('project:projects(id, title, research_domain, status)')
      .eq('user_id', user.id)
      .limit(5),
    supabase
      .from('connections')
      .select(
        'id, requester:profiles!connections_requester_id_fkey(id, full_name, role)'
      )
      .eq('addressee_id', user.id)
      .eq('status', 'pending'),
    supabase
      .from('tasks')
      .select('id, project_id, title, status, priority, due_date')
      .eq('assignee_id', user.id)
      .neq('status', 'completed')
      .order('due_date', { ascending: true })
      .limit(5),
    supabase
      .from('notifications')
      .select('id, title, body, link, is_read, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(5),
    supabase
      .from('messages')
      .select(
        'id, conversation_id, content, created_at, sender:profiles!messages_sender_id_fkey(full_name)'
      )
      .neq('sender_id', user.id)
      .order('created_at', { ascending: false })
      .limit(4),
  ]);

  const topMatches = candidates
    .map((c) => computeKeywordMatch(profile, c))
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 3);

  const activeProjects = (myMemberships ?? [])
    .map((m: { project: unknown }) =>
      Array.isArray(m.project) ? m.project[0] : m.project
    )
    .filter(Boolean) as {
    id: string;
    title: string;
    research_domain: string;
    status: string;
  }[];

  const unreadCount = (notifications ?? []).filter((n) => !n.is_read).length;

  return (
    <AppShell profile={profile} unreadNotifications={unreadCount}>
      <div className="space-y-6">
        {/* Welcome & Quick Actions */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl border border-border bg-card p-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Welcome back, {profile.full_name}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {profile.campus?.name ?? 'Amrita Vishwa Vidyapeetham'} · Profile{' '}
              <span className="font-semibold text-maroon">
                {profile.profile_completion}%
              </span>{' '}
              complete
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link href="/projects/create">
              <Button size="sm">
                <Plus className="h-4 w-4" /> Create Project
              </Button>
            </Link>
            <Link href="/discover">
              <Button size="sm" variant="outline">
                <Compass className="h-4 w-4" /> Discover Researchers
              </Button>
            </Link>
            <Link href="/mentors">
              <Button size="sm" variant="outline">
                <GraduationCap className="h-4 w-4" /> Find Mentors
              </Button>
            </Link>
          </div>
        </div>

        {/* Summary Metrics */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="pt-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Active Projects</p>
                <p className="text-2xl font-bold mt-1">
                  {activeProjects.length}
                </p>
              </div>
              <FolderKanban className="h-8 w-8 text-maroon/80" />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">
                  Pending Connections
                </p>
                <p className="text-2xl font-bold mt-1">
                  {(pendingConns ?? []).length}
                </p>
              </div>
              <Users className="h-8 w-8 text-maroon/80" />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Assigned Tasks</p>
                <p className="text-2xl font-bold mt-1">
                  {(assignedTasks ?? []).length}
                </p>
              </div>
              <CheckSquare className="h-8 w-8 text-maroon/80" />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">
                  Unread Notifications
                </p>
                <p className="text-2xl font-bold mt-1">{unreadCount}</p>
              </div>
              <Bell className="h-8 w-8 text-maroon/80" />
            </CardContent>
          </Card>
        </div>

        {/* Recommended Collaborators & Projects */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-maroon" /> Recommended
                Collaborators
              </CardTitle>
              <Link
                href="/matches"
                className="text-xs font-medium text-maroon hover:underline"
              >
                View all
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {topMatches.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Complete your profile interests to unlock collaborator
                  recommendations.
                </p>
              ) : (
                topMatches.map((m) => (
                  <Link
                    key={m.profile.id}
                    href={`/profile/${m.profile.id}`}
                    className="flex items-center justify-between rounded-xl border border-border p-3 hover:border-maroon/40"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-maroon text-white text-xs font-bold">
                        {getInitials(m.profile.full_name)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">
                          {m.profile.full_name}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {m.reasons[0]}
                        </p>
                      </div>
                    </div>
                    <Badge variant="maroon">{m.matchScore}%</Badge>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <FolderKanban className="h-4 w-4 text-maroon" /> Recommended
                Projects
              </CardTitle>
              <Link
                href="/projects"
                className="text-xs font-medium text-maroon hover:underline"
              >
                Browse hub
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {(recruitingProjects ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No recruiting projects right now.
                </p>
              ) : (
                (recruitingProjects ?? []).map((p) => (
                  <Link
                    key={p.id}
                    href={`/projects/${p.id}`}
                    className="flex items-center justify-between rounded-xl border border-border p-3 hover:border-maroon/40"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">
                        {p.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {p.research_domain}
                      </p>
                    </div>
                    <Badge variant="success">Recruiting</Badge>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Active Workspaces, Tasks/Deadlines, Recent Messages & Notifications */}
        <div className="grid gap-6 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-maroon" /> Assigned Tasks
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {(assignedTasks ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No open tasks assigned to you.
                </p>
              ) : (
                (assignedTasks ?? []).map((t) => (
                  <Link
                    key={t.id}
                    href={`/workspace/${t.project_id}`}
                    className="block rounded-xl border border-border p-3 hover:border-maroon/40"
                  >
                    <p className="text-sm font-medium">{t.title}</p>
                    <p className="text-xs text-muted-foreground capitalize mt-0.5">
                      {t.status.replace('_', ' ')} · {t.priority} priority
                      {t.due_date ? ` · Due ${t.due_date}` : ''}
                    </p>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-maroon" /> Recent
                Messages
              </CardTitle>
              <Link
                href="/messages"
                className="text-xs font-medium text-maroon hover:underline"
              >
                Open chat
              </Link>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {(recentMessages ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No recent messages.
                </p>
              ) : (
                (recentMessages ?? []).map((m: Record<string, unknown>) => {
                  const sender = Array.isArray(m.sender)
                    ? m.sender[0]
                    : m.sender;
                  return (
                    <Link
                      key={m.id as string}
                      href={`/messages?c=${m.conversation_id}`}
                      className="block rounded-xl border border-border p-3 hover:border-maroon/40"
                    >
                      <p className="text-xs font-semibold">
                        {(sender as { full_name?: string } | null)?.full_name ??
                          'Member'}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {m.content as string}
                      </p>
                    </Link>
                  );
                })
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-maroon" /> Notifications
              </CardTitle>
              <Link
                href="/notifications"
                className="text-xs font-medium text-maroon hover:underline"
              >
                View all
              </Link>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {(notifications ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No notifications yet.
                </p>
              ) : (
                (notifications ?? []).map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl border border-border p-3 text-xs"
                  >
                    <p className="font-semibold">{n.title}</p>
                    <p className="text-muted-foreground mt-0.5">
                      {formatRelativeDate(n.created_at)}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
