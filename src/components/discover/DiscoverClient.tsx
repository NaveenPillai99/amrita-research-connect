'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  Bookmark,
  UserPlus,
  Check,
  MapPin,
  Building2,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Users,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { getInitials } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { useToast } from '@/components/providers/ToastProvider';
import type { Campus, Department, Profile } from '@/types/database';

interface DiscoverClientProps {
  currentUser: Profile;
  researchers: Profile[];
  campuses: Campus[];
  departments: Department[];
  initialBookmarkedIds: string[];
  initialConnectionMap: Record<string, string>;
}

const PAGE_SIZE = 9;

export function DiscoverClient({
  currentUser,
  researchers,
  campuses,
  departments,
  initialBookmarkedIds,
  initialConnectionMap,
}: DiscoverClientProps) {
  const { toast } = useToast();
  const [query, setQuery] = useState('');
  const [campusFilter, setCampusFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [domainFilter, setDomainFilter] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'relevance' | 'recent'>('relevance');
  const [page, setPage] = useState(1);

  const [bookmarked, setBookmarked] = useState<Set<string>>(
    new Set(initialBookmarkedIds)
  );
  const [connections, setConnections] = useState<Record<string, string>>(
    initialConnectionMap
  );

  const myInterestNames = useMemo(
    () => new Set((currentUser.interests ?? []).map((i) => i.name)),
    [currentUser.interests]
  );

  const allDomains = useMemo(() => {
    const set = new Set<string>();
    researchers.forEach((r) =>
      (r.interests ?? []).forEach((i) => set.add(i.domain))
    );
    return Array.from(set).sort();
  }, [researchers]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return researchers
      .filter((r) => {
        if (savedOnly && !bookmarked.has(r.id)) return false;
        if (campusFilter && r.campus_id !== campusFilter) return false;
        if (deptFilter && r.department_id !== deptFilter) return false;
        if (
          availabilityFilter &&
          r.availability_status !== availabilityFilter
        ) {
          return false;
        }
        if (
          domainFilter &&
          !(r.interests ?? []).some((i) => i.domain === domainFilter)
        ) {
          return false;
        }
        if (q) {
          const haystack = [
            r.full_name,
            r.specialization ?? '',
            r.bio ?? '',
            ...(r.interests ?? []).map((i) => i.name),
            ...(r.skills ?? []).map((s) => s.name),
          ]
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .map((r) => {
        const commonInterests = (r.interests ?? []).filter((i) =>
          myInterestNames.has(i.name)
        );
        return { researcher: r, commonInterests };
      })
      .sort((a, b) => {
        if (sortBy === 'relevance') {
          const scoreA =
            a.commonInterests.length * 10 + a.researcher.profile_completion;
          const scoreB =
            b.commonInterests.length * 10 + b.researcher.profile_completion;
          return scoreB - scoreA;
        }
        return (
          new Date(b.researcher.updated_at).getTime() -
          new Date(a.researcher.updated_at).getTime()
        );
      });
  }, [
    researchers,
    query,
    campusFilter,
    deptFilter,
    domainFilter,
    availabilityFilter,
    savedOnly,
    bookmarked,
    sortBy,
    myInterestNames,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const toggleBookmark = async (targetId: string) => {
    const supabase = createClient();
    const isSaved = bookmarked.has(targetId);
    if (isSaved) {
      await supabase
        .from('bookmarks')
        .delete()
        .eq('user_id', currentUser.id)
        .eq('target_type', 'researcher')
        .eq('target_id', targetId);
      setBookmarked((prev) => {
        const next = new Set(prev);
        next.delete(targetId);
        return next;
      });
      toast('Removed from saved researchers.', 'info');
    } else {
      await supabase.from('bookmarks').insert({
        user_id: currentUser.id,
        target_type: 'researcher',
        target_id: targetId,
      });
      setBookmarked((prev) => new Set(prev).add(targetId));
      toast('Researcher saved to bookmarks.', 'success');
    }
  };

  const handleConnect = async (targetId: string) => {
    const supabase = createClient();
    const { error } = await supabase.from('connections').insert({
      requester_id: currentUser.id,
      addressee_id: targetId,
      status: 'pending',
    });

    if (error) {
      toast(error.message, 'error');
      return;
    }

    await supabase.from('notifications').insert({
      user_id: targetId,
      type: 'connection_request',
      title: 'New Connection Request',
      body: `${currentUser.full_name} wants to connect with you for research collaboration.`,
      link: '/connections',
    });

    setConnections((prev) => ({ ...prev, [targetId]: 'pending' }));
    toast('Connection request sent!', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Discover Researchers
          </h1>
          <p className="text-sm text-muted-foreground">
            Find students and faculty across Amrita campuses with shared
            interests or complementary skills.
          </p>
        </div>
        <Link href="/matches">
          <Button variant="primary" size="sm">
            <Sparkles className="h-4 w-4" /> AI Matchmaker
          </Button>
        </Link>
      </div>

      {/* Search & Filters */}
      <Card>
        <CardContent className="pt-5 space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                className="pl-10"
                placeholder="Search by name, research area (e.g. NLP), or technical skill (e.g. PyTorch)..."
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <Select
              className="md:w-44"
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'relevance' | 'recent')
              }
            >
              <option value="relevance">Sort: Relevance</option>
              <option value="recent">Sort: Recently Active</option>
            </Select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Select
              value={campusFilter}
              onChange={(e) => {
                setCampusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Campuses</option>
              {campuses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>

            <Select
              value={deptFilter}
              onChange={(e) => {
                setDeptFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>

            <Select
              value={domainFilter}
              onChange={(e) => {
                setDomainFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Research Domains</option>
              {allDomains.map((dom) => (
                <option key={dom} value={dom}>
                  {dom}
                </option>
              ))}
            </Select>

            <Select
              value={availabilityFilter}
              onChange={(e) => {
                setAvailabilityFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Any Availability</option>
              <option value="available">Available</option>
              <option value="open_to_mentoring">Open to Mentoring</option>
              <option value="busy">Busy</option>
            </Select>

            <button
              type="button"
              onClick={() => {
                setSavedOnly(!savedOnly);
                setPage(1);
              }}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                savedOnly
                  ? 'border-maroon bg-maroon-soft text-maroon'
                  : 'border-border bg-card text-foreground hover:bg-muted'
              }`}
            >
              <Bookmark className="h-4 w-4" />
              Saved ({bookmarked.size})
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      {paginated.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matching researchers found"
          description="Try broadening your search keywords or clearing some campus and domain filters."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {paginated.map(({ researcher, commonInterests }) => {
            const connStatus = connections[researcher.id];
            const isSaved = bookmarked.has(researcher.id);

            return (
              <Card
                key={researcher.id}
                className="flex flex-col justify-between hover:border-maroon/40 transition-colors"
              >
                <CardContent className="pt-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-maroon text-white font-semibold text-sm">
                        {getInitials(researcher.full_name)}
                      </div>
                      <div className="min-w-0">
                        <Link
                          href={`/profile/${researcher.id}`}
                          className="font-semibold text-foreground hover:text-maroon truncate block"
                        >
                          {researcher.full_name}
                        </Link>
                        <p className="text-xs text-muted-foreground capitalize truncate">
                          {researcher.role}
                          {researcher.degree ? ` · ${researcher.degree}` : ''}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleBookmark(researcher.id)}
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                        isSaved
                          ? 'text-maroon bg-maroon-soft'
                          : 'text-muted-foreground hover:bg-muted'
                      }`}
                      aria-label="Save researcher"
                    >
                      <Bookmark
                        className="h-4 w-4"
                        fill={isSaved ? 'currentColor' : 'none'}
                      />
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                    {researcher.campus?.name && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {researcher.campus.name}
                      </span>
                    )}
                    {researcher.department?.code && (
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="h-3.5 w-3.5" />
                        {researcher.department.code}
                      </span>
                    )}
                  </div>

                  {commonInterests.length > 0 && (
                    <div className="rounded-xl bg-maroon-soft border border-maroon-border px-3 py-1.5 text-xs text-maroon font-medium">
                      {commonInterests.length} shared interest
                      {commonInterests.length > 1 ? 's' : ''}:{' '}
                      {commonInterests
                        .slice(0, 2)
                        .map((i) => i.name)
                        .join(', ')}
                    </div>
                  )}

                  <p className="text-xs text-muted-foreground line-clamp-3">
                    {researcher.bio ||
                      researcher.specialization ||
                      'Researcher at Amrita Vishwa Vidyapeetham.'}
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {(researcher.skills ?? []).slice(0, 4).map((s) => (
                      <Badge key={s.id} variant="default">
                        {s.name}
                      </Badge>
                    ))}
                  </div>
                </CardContent>

                <div className="px-5 pb-5 pt-2 flex items-center gap-2">
                  <Link href={`/profile/${researcher.id}`} className="flex-1">
                    <Button variant="outline" size="sm" className="w-full">
                      View Profile
                    </Button>
                  </Link>
                  {connStatus === 'accepted' ? (
                    <Badge variant="success" className="px-3 py-1.5">
                      <Check className="h-3.5 w-3.5" /> Connected
                    </Badge>
                  ) : connStatus === 'pending' ? (
                    <Badge variant="warning" className="px-3 py-1.5">
                      Pending
                    </Badge>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => handleConnect(researcher.id)}
                    >
                      <UserPlus className="h-3.5 w-3.5" /> Connect
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-xs text-muted-foreground">
            Showing {(safePage - 1) * PAGE_SIZE + 1}–
            {Math.min(safePage * PAGE_SIZE, filtered.length)} of{' '}
            {filtered.length} researchers
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="h-4 w-4" /> Prev
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
