'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Plus,
  Search,
  Bookmark,
  FolderKanban,
  Calendar,
  Users,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { useToast } from '@/components/providers/ToastProvider';
import type { Project } from '@/types/database';

interface ProjectsClientProps {
  userId: string;
  projects: Project[];
  initialBookmarks: string[];
}

export function ProjectsClient({
  userId,
  projects,
  initialBookmarks,
}: ProjectsClientProps) {
  const { toast } = useToast();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [domainFilter, setDomainFilter] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);
  const [bookmarks, setBookmarks] = useState<Set<string>>(
    new Set(initialBookmarks)
  );

  const domains = useMemo(() => {
    const s = new Set<string>();
    projects.forEach((p) => s.add(p.research_domain));
    return Array.from(s).sort();
  }, [projects]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (savedOnly && !bookmarks.has(p.id)) return false;
      if (statusFilter && p.status !== statusFilter) return false;
      if (domainFilter && p.research_domain !== domainFilter) return false;
      if (q) {
        const text = [
          p.title,
          p.description,
          p.research_domain,
          ...(p.required_skills ?? []),
        ]
          .join(' ')
          .toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [projects, query, statusFilter, domainFilter, savedOnly, bookmarks]);

  const toggleBookmark = async (projectId: string) => {
    const supabase = createClient();
    if (bookmarks.has(projectId)) {
      await supabase
        .from('bookmarks')
        .delete()
        .eq('user_id', userId)
        .eq('target_type', 'project')
        .eq('target_id', projectId);
      setBookmarks((prev) => {
        const next = new Set(prev);
        next.delete(projectId);
        return next;
      });
      toast('Removed project bookmark.', 'info');
    } else {
      await supabase.from('bookmarks').insert({
        user_id: userId,
        target_type: 'project',
        target_id: projectId,
      });
      setBookmarks((prev) => new Set(prev).add(projectId));
      toast('Project bookmarked!', 'success');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Research Project Hub
          </h1>
          <p className="text-sm text-muted-foreground">
            Explore active research opportunities, apply to teams, or publish
            your own study.
          </p>
        </div>
        <Link href="/projects/create">
          <Button size="sm">
            <Plus className="h-4 w-4" /> Publish Project
          </Button>
        </Link>
      </div>

      <Card>
        <CardContent className="pt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative sm:col-span-2 lg:col-span-1">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              className="pl-10"
              placeholder="Search projects or skills..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <Select
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
          >
            <option value="">All Domains</option>
            {domains.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </Select>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="recruiting">Recruiting</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="archived">Archived</option>
          </Select>
          <button
            type="button"
            onClick={() => setSavedOnly(!savedOnly)}
            className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
              savedOnly
                ? 'border-maroon bg-maroon-soft text-maroon'
                : 'border-border bg-card text-foreground hover:bg-muted'
            }`}
          >
            <Bookmark className="h-4 w-4" /> Bookmarked ({bookmarks.size})
          </button>
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No research projects match your filters"
          description="Try clearing filters or publish a new research opportunity to recruit collaborators."
          action={
            <Link href="/projects/create">
              <Button size="sm">Create Research Project</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filtered.map((p) => {
            const isSaved = bookmarks.has(p.id);
            return (
              <Card
                key={p.id}
                className="flex flex-col justify-between hover:border-maroon/40 transition-colors"
              >
                <CardContent className="pt-5 space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Badge variant="maroon" className="mb-2">
                        {p.research_domain}
                      </Badge>
                      <Link
                        href={`/projects/${p.id}`}
                        className="text-base font-bold text-foreground hover:text-maroon block"
                      >
                        {p.title}
                      </Link>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleBookmark(p.id)}
                      className={`p-1.5 rounded-lg cursor-pointer ${
                        isSaved
                          ? 'text-maroon bg-maroon-soft'
                          : 'text-muted-foreground hover:bg-muted'
                      }`}
                      aria-label="Bookmark project"
                    >
                      <Bookmark
                        className="h-4 w-4"
                        fill={isSaved ? 'currentColor' : 'none'}
                      />
                    </button>
                  </div>

                  <p className="text-xs text-muted-foreground line-clamp-3">
                    {p.description}
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {(p.required_skills ?? []).slice(0, 4).map((skill) => (
                      <Badge key={skill} variant="default">
                        {skill}
                      </Badge>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground pt-1">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" /> Team size:{' '}
                      {p.required_team_size}
                    </span>
                    {p.application_deadline && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" /> Deadline:{' '}
                        {new Date(p.application_deadline).toLocaleDateString(
                          'en-IN'
                        )}
                      </span>
                    )}
                    <Badge
                      variant={
                        p.status === 'recruiting'
                          ? 'success'
                          : p.status === 'in_progress'
                          ? 'warning'
                          : 'outline'
                      }
                      className="capitalize"
                    >
                      {p.status.replace('_', ' ')}
                    </Badge>
                  </div>
                </CardContent>

                <div className="px-5 pb-5 pt-2 flex items-center justify-between border-t border-border/60 mt-2">
                  <span className="text-xs text-muted-foreground">
                    Lead: {p.owner?.full_name ?? 'Researcher'}
                  </span>
                  <Link href={`/projects/${p.id}`}>
                    <Button size="sm" variant="outline">
                      View Details
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
