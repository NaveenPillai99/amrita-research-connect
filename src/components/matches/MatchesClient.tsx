'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  UserPlus,
  Check,
  Info,
  RefreshCw,
  MapPin,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { getInitials } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { useToast } from '@/components/providers/ToastProvider';
import type { CollaboratorMatch, Profile } from '@/types/database';

interface MatchesClientProps {
  currentUser: Profile;
  initialConnectionMap: Record<string, string>;
}

export function MatchesClient({
  currentUser,
  initialConnectionMap,
}: MatchesClientProps) {
  const { toast } = useToast();
  const [matches, setMatches] = useState<CollaboratorMatch[]>([]);
  const [mode, setMode] = useState<'semantic_pgvector' | 'keyword_fallback'>(
    'keyword_fallback'
  );
  const [loading, setLoading] = useState(true);
  const [connections, setConnections] = useState<Record<string, string>>(
    initialConnectionMap
  );

  const loadMatches = async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const res = await fetch('/api/matches');
      if (!res.ok) throw new Error('Failed to load matches');
      const data = await res.json();
      setMatches(data.matches ?? []);
      setMode(data.mode ?? 'keyword_fallback');
    } catch {
      toast('Could not load collaborator recommendations.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetch('/api/matches')
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => {
        if (!active) return;
        setMatches(data.matches ?? []);
        setMode(data.mode ?? 'keyword_fallback');
      })
      .catch(() => {
        if (active) toast('Could not load collaborator recommendations.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
      body: `${currentUser.full_name} connected with you via AI Matchmaker.`,
      link: '/connections',
    });
    setConnections((prev) => ({ ...prev, [targetId]: 'pending' }));
    toast('Connection request sent!', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">
              AI Collaborator Recommendations
            </h1>
            <Badge variant="maroon">
              {mode === 'semantic_pgvector'
                ? 'pgvector Semantic Embeddings'
                : 'Keyword & Concept Fallback'}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Matches based on research interests, complementary skills,
            availability, and related academic terminology.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => loadMatches(true)}>
          <RefreshCw className="h-4 w-4" /> Refresh Matches
        </Button>
      </div>

      {/* Transparency Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-maroon-border bg-maroon-soft p-4 text-xs text-foreground">
        <Info className="h-4 w-4 text-maroon shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>About Match Scores:</strong> These scores are generated from
          profile text similarity, shared research domains, and complementary
          skill heuristics to help you discover potential peers. They are{' '}
          <strong>not</strong> a scientifically validated measure of research
          compatibility or academic performance.
        </p>
      </div>

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-64 w-full" />
          ))}
        </div>
      ) : matches.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No recommendations yet"
          description="Complete your research interests, skills, and biography in Settings to receive personalized collaborator matches."
          action={
            <Link href="/settings">
              <Button size="sm">Update Profile</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {matches.map((m) => {
            const connStatus = connections[m.profile.id];
            return (
              <Card
                key={m.profile.id}
                className="flex flex-col justify-between hover:border-maroon/40 transition-colors"
              >
                <CardContent className="pt-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-maroon text-white font-semibold text-sm">
                        {getInitials(m.profile.full_name)}
                      </div>
                      <div className="min-w-0">
                        <Link
                          href={`/profile/${m.profile.id}`}
                          className="font-semibold text-foreground hover:text-maroon truncate block"
                        >
                          {m.profile.full_name}
                        </Link>
                        <p className="text-xs text-muted-foreground flex items-center gap-1.5 capitalize">
                          <span>{m.profile.role}</span>
                          {m.profile.campus?.name && (
                            <>
                              <span>·</span>
                              <MapPin className="h-3 w-3" />
                              <span>{m.profile.campus.name}</span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="inline-flex items-center gap-1 rounded-xl bg-maroon px-2.5 py-1 text-xs font-bold text-white">
                        {m.matchScore}% Match
                      </span>
                    </div>
                  </div>

                  {m.sharedInterests.length > 0 && (
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                        Shared Research Interests
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {m.sharedInterests.map((item) => (
                          <Badge key={item} variant="maroon">
                            {item}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {m.complementarySkills.length > 0 && (
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                        Complementary Skills
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {m.complementarySkills.map((skill) => (
                          <Badge key={skill} variant="default">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                      Why Recommended
                    </p>
                    <ul className="space-y-1 text-xs text-muted-foreground list-disc pl-4">
                      {m.reasons.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                  </div>
                </CardContent>

                <div className="px-5 pb-5 pt-2 flex items-center gap-2">
                  <Link href={`/profile/${m.profile.id}`} className="flex-1">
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
                      onClick={() => handleConnect(m.profile.id)}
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
    </div>
  );
}
