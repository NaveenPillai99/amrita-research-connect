'use client';

import React, { useState } from 'react';
import {
  ShieldCheck,
  UserCheck,
  Ban,
  CheckCircle2,
  XCircle,
  Plus,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { formatRelativeDate } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/providers/ToastProvider';
import type { Campus, Department, Profile } from '@/types/database';

interface ReportRow {
  id: string;
  target_type: string;
  target_id: string;
  reason: string;
  status: string;
  created_at: string;
}

interface AuditLogRow {
  id: string;
  action: string;
  target_type: string | null;
  created_at: string;
  actor?: { full_name: string } | null;
}

export function AdminClient({
  adminId,
  stats,
  initialUsers,
  initialReports,
  initialCampuses,
  initialDepartments,
  initialAuditLogs,
}: {
  adminId: string;
  stats: {
    usersCount: number;
    projectsCount: number;
    connectionsCount: number;
    discussionsCount: number;
  };
  initialUsers: Profile[];
  initialReports: ReportRow[];
  initialCampuses: Campus[];
  initialDepartments: Department[];
  initialAuditLogs: AuditLogRow[];
}) {
  const { toast } = useToast();
  const [users, setUsers] = useState(initialUsers);
  const [reports, setReports] = useState(initialReports);
  const [campuses, setCampuses] = useState(initialCampuses);
  const [departments, setDepartments] = useState(initialDepartments);
  const [auditLogs, setAuditLogs] = useState(initialAuditLogs);

  const [campusName, setCampusName] = useState('');
  const [campusCode, setCampusCode] = useState('');
  const [campusCity, setCampusCity] = useState('');
  const [campusState, setCampusState] = useState('');

  const [deptName, setDeptName] = useState('');
  const [deptCode, setDeptCode] = useState('');

  const logAudit = async (
    action: string,
    targetType: string,
    targetId?: string
  ) => {
    const supabase = createClient();
    const { data } = await supabase
      .from('audit_logs')
      .insert({
        actor_id: adminId,
        action,
        target_type: targetType,
        target_id: targetId ?? null,
      })
      .select('id, action, target_type, created_at')
      .single();
    if (data) {
      setAuditLogs((prev) => [
        { ...(data as AuditLogRow), actor: { full_name: 'You' } },
        ...prev,
      ]);
    }
  };

  const toggleFacultyVerified = async (u: Profile) => {
    const next = !u.is_faculty_verified;
    const supabase = createClient();
    const { error } = await supabase
      .from('profiles')
      .update({ is_faculty_verified: next })
      .eq('id', u.id);
    if (error) {
      toast(error.message, 'error');
      return;
    }
    setUsers((prev) =>
      prev.map((x) => (x.id === u.id ? { ...x, is_faculty_verified: next } : x))
    );
    await logAudit(
      next ? 'verify_faculty' : 'unverify_faculty',
      'profile',
      u.id
    );
    toast(
      next ? 'Faculty verified.' : 'Faculty verification revoked.',
      'success'
    );
  };

  const toggleSuspend = async (u: Profile) => {
    const next = !u.is_suspended;
    const supabase = createClient();
    const { error } = await supabase
      .from('profiles')
      .update({ is_suspended: next })
      .eq('id', u.id);
    if (error) {
      toast(error.message, 'error');
      return;
    }
    setUsers((prev) =>
      prev.map((x) => (x.id === u.id ? { ...x, is_suspended: next } : x))
    );
    await logAudit(next ? 'suspend_user' : 'unsuspend_user', 'profile', u.id);
    toast(next ? 'Account suspended.' : 'Account reinstated.', 'info');
  };

  const resolveReport = async (
    rep: ReportRow,
    status: 'resolved' | 'dismissed'
  ) => {
    const supabase = createClient();
    const { error } = await supabase
      .from('reports')
      .update({ status, reviewed_by: adminId })
      .eq('id', rep.id);
    if (error) {
      toast(error.message, 'error');
      return;
    }
    setReports((prev) =>
      prev.map((r) => (r.id === rep.id ? { ...r, status } : r))
    );
    await logAudit(`report_${status}`, 'report', rep.id);
    toast(`Report marked ${status}.`, 'success');
  };

  const handleAddCampus = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    const { data, error } = await supabase
      .from('campuses')
      .insert({
        name: campusName.trim(),
        code: campusCode.trim().toUpperCase(),
        city: campusCity.trim(),
        state: campusState.trim(),
      })
      .select('*')
      .single();
    if (error || !data) {
      toast(error?.message || 'Failed to add campus.', 'error');
      return;
    }
    setCampuses((prev) => [...prev, data as Campus]);
    setCampusName('');
    setCampusCode('');
    setCampusCity('');
    setCampusState('');
    await logAudit('create_campus', 'campus', data.id);
    toast('Campus added.', 'success');
  };

  const handleAddDept = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    const { data, error } = await supabase
      .from('departments')
      .insert({
        name: deptName.trim(),
        code: deptCode.trim().toUpperCase(),
      })
      .select('*')
      .single();
    if (error || !data) {
      toast(error?.message || 'Failed to add department.', 'error');
      return;
    }
    setDepartments((prev) => [...prev, data as Department]);
    setDeptName('');
    setDeptCode('');
    await logAudit('create_department', 'department', data.id);
    toast('Department added.', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2.5">
        <ShieldCheck className="h-7 w-7 text-maroon" />
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Administrator Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            Verify faculty identities, moderate reports, manage campuses, and
            inspect audit logs.
          </p>
        </div>
      </div>

      {/* Platform Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground">Registered Members</p>
            <p className="text-2xl font-bold mt-1">{stats.usersCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground">Research Projects</p>
            <p className="text-2xl font-bold mt-1">{stats.projectsCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground">
              Accepted Connections
            </p>
            <p className="text-2xl font-bold mt-1">{stats.connectionsCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground">Forum Threads</p>
            <p className="text-2xl font-bold mt-1">{stats.discussionsCount}</p>
          </CardContent>
        </Card>
      </div>

      {/* User & Faculty Verification */}
      <Card>
        <CardHeader>
          <CardTitle>User Management &amp; Faculty Verification</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5 max-h-96 overflow-y-auto">
          {users.map((u) => (
            <div
              key={u.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border p-3 text-sm"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{u.full_name}</span>
                  <Badge variant="outline" className="capitalize">
                    {u.role}
                  </Badge>
                  {u.is_faculty_verified && (
                    <Badge variant="success">Verified Faculty</Badge>
                  )}
                  {u.is_suspended && <Badge variant="danger">Suspended</Badge>}
                </div>
                <p className="text-xs text-muted-foreground">{u.email}</p>
              </div>
              <div className="flex items-center gap-2">
                {u.role === 'faculty' && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => toggleFacultyVerified(u)}
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    {u.is_faculty_verified ? 'Revoke' : 'Verify Faculty'}
                  </Button>
                )}
                {u.id !== adminId && (
                  <Button
                    size="sm"
                    variant={u.is_suspended ? 'outline' : 'danger'}
                    onClick={() => toggleSuspend(u)}
                  >
                    <Ban className="h-3.5 w-3.5" />
                    {u.is_suspended ? 'Reinstate' : 'Suspend'}
                  </Button>
                )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Moderation Reports */}
      <Card>
        <CardHeader>
          <CardTitle>Content &amp; User Reports</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {reports.length === 0 ? (
            <p className="text-sm text-muted-foreground">No reports filed.</p>
          ) : (
            reports.map((rep) => (
              <div
                key={rep.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border p-3 text-sm"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="maroon" className="capitalize">
                      {rep.target_type}
                    </Badge>
                    <Badge
                      variant={
                        rep.status === 'pending' ? 'warning' : 'outline'
                      }
                      className="capitalize"
                    >
                      {rep.status}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {formatRelativeDate(rep.created_at)}
                    </span>
                  </div>
                  <p className="text-xs mt-1">{rep.reason}</p>
                </div>
                {rep.status === 'pending' && (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => resolveReport(rep, 'resolved')}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Resolve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => resolveReport(rep, 'dismissed')}
                    >
                      <XCircle className="h-3.5 w-3.5" /> Dismiss
                    </Button>
                  </div>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Campus & Department Directory Management */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Campuses ({campuses.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <form onSubmit={handleAddCampus} className="grid grid-cols-2 gap-2">
              <Input
                required
                placeholder="Name (e.g. Mysuru)"
                value={campusName}
                onChange={(e) => setCampusName(e.target.value)}
              />
              <Input
                required
                placeholder="Code (e.g. MY)"
                value={campusCode}
                onChange={(e) => setCampusCode(e.target.value)}
              />
              <Input
                required
                placeholder="City"
                value={campusCity}
                onChange={(e) => setCampusCity(e.target.value)}
              />
              <Input
                required
                placeholder="State"
                value={campusState}
                onChange={(e) => setCampusState(e.target.value)}
              />
              <Button type="submit" size="sm" className="col-span-2">
                <Plus className="h-3.5 w-3.5" /> Add Campus
              </Button>
            </form>
            <div className="flex flex-wrap gap-1.5">
              {campuses.map((c) => (
                <Badge key={c.id} variant="outline">
                  {c.name} ({c.code})
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Departments ({departments.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <form onSubmit={handleAddDept} className="flex gap-2">
              <Input
                required
                placeholder="Department Name"
                value={deptName}
                onChange={(e) => setDeptName(e.target.value)}
              />
              <Input
                required
                className="w-24"
                placeholder="Code"
                value={deptCode}
                onChange={(e) => setDeptCode(e.target.value)}
              />
              <Button type="submit" size="sm">
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </form>
            <div className="flex flex-wrap gap-1.5">
              {departments.map((d) => (
                <Badge key={d.id} variant="outline">
                  {d.name} ({d.code})
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Audit Logs */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Administrative Audit Logs</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 max-h-64 overflow-y-auto text-xs">
          {auditLogs.length === 0 ? (
            <p className="text-muted-foreground">No audit events recorded.</p>
          ) : (
            auditLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between border-b border-border/60 pb-2"
              >
                <span>
                  <strong>{log.actor?.full_name ?? 'Admin'}</strong> performed{' '}
                  <code className="rounded bg-muted px-1.5 py-0.5">
                    {log.action}
                  </code>{' '}
                  ({log.target_type})
                </span>
                <span className="text-muted-foreground">
                  {formatRelativeDate(log.created_at)}
                </span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
