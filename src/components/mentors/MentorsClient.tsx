'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { GraduationCap, ShieldCheck, Check, X, Send } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { getInitials } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { useToast } from '@/components/providers/ToastProvider';
import type { Profile } from '@/types/database';

interface MentorshipRequestRow {
  id: string;
  student_id: string;
  faculty_id: string;
  topic: string;
  message: string;
  status: string;
  student?: { id: string; full_name: string };
  faculty?: { id: string; full_name: string };
}

export function MentorsClient({
  currentUser,
  facultyProfiles,
  initialRequests,
  preselectedFacultyId,
}: {
  currentUser: Profile;
  facultyProfiles: Profile[];
  initialRequests: MentorshipRequestRow[];
  preselectedFacultyId: string | null;
}) {
  const { toast } = useToast();
  const [requests, setRequests] =
    useState<MentorshipRequestRow[]>(initialRequests);
  const [selectedFacultyId, setSelectedFacultyId] = useState<string | null>(
    preselectedFacultyId
  );
  const [topic, setTopic] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFacultyId) return;
    setSubmitting(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('mentorship_requests')
        .insert({
          student_id: currentUser.id,
          faculty_id: selectedFacultyId,
          topic: topic.trim(),
          message: message.trim(),
          status: 'pending',
        })
        .select(
          '*, faculty:profiles!mentorship_requests_faculty_id_fkey(id, full_name)'
        )
        .single();

      if (error || !data) {
        toast(error?.message || 'Failed to submit request.', 'error');
        return;
      }

      await supabase.from('notifications').insert({
        user_id: selectedFacultyId,
        type: 'mentorship_request',
        title: 'New Mentorship Request',
        body: `${currentUser.full_name} requested mentorship on "${topic.trim()}".`,
        link: '/mentors',
      });

      setRequests((prev) => [data as unknown as MentorshipRequestRow, ...prev]);
      setSelectedFacultyId(null);
      setTopic('');
      setMessage('');
      toast('Mentorship request submitted!', 'success');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDecision = async (
    req: MentorshipRequestRow,
    decision: 'accepted' | 'rejected'
  ) => {
    const supabase = createClient();
    const { error } = await supabase
      .from('mentorship_requests')
      .update({ status: decision })
      .eq('id', req.id);
    if (error) {
      toast(error.message, 'error');
      return;
    }
    await supabase.from('notifications').insert({
      user_id: req.student_id,
      type: 'mentorship_update',
      title: `Mentorship Request ${
        decision === 'accepted' ? 'Accepted' : 'Declined'
      }`,
      body: `${currentUser.full_name} ${decision} your mentorship request on "${req.topic}".`,
      link: '/mentors',
    });
    setRequests((prev) =>
      prev.map((r) => (r.id === req.id ? { ...r, status: decision } : r))
    );
    toast(`Request ${decision}.`, decision === 'accepted' ? 'success' : 'info');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Faculty Mentors</h1>
        <p className="text-sm text-muted-foreground">
          Discover verified Amrita faculty members, explore mentorship topics,
          and request research supervision.
        </p>
      </div>

      {/* Mentorship Request Modal/Form */}
      {selectedFacultyId && (
        <Card className="border-maroon">
          <CardHeader>
            <CardTitle>Submit Mentorship Request</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleRequestSubmit} className="space-y-3">
              <Input
                required
                placeholder="Research Topic (e.g., Indic Aspect-Based Sentiment Analysis)"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
              />
              <Textarea
                required
                placeholder="Introduce your background, problem statement, and how you hope to collaborate..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
              <div className="flex gap-2 justify-end">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedFacultyId(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={submitting}>
                  <Send className="h-4 w-4" /> Send Request
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Requests Section */}
      {requests.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>
              {currentUser.role === 'faculty'
                ? 'Incoming Mentorship Requests'
                : 'My Mentorship Requests'}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {requests.map((r) => (
              <div
                key={r.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border p-3.5"
              >
                <div>
                  <p className="text-sm font-semibold">{r.topic}</p>
                  <p className="text-xs text-muted-foreground">
                    {currentUser.role === 'faculty'
                      ? `From: ${r.student?.full_name ?? 'Student'}`
                      : `To: ${r.faculty?.full_name ?? 'Faculty'}`}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {r.message}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {currentUser.role === 'faculty' && r.status === 'pending' ? (
                    <>
                      <Button
                        size="sm"
                        onClick={() => handleDecision(r, 'accepted')}
                      >
                        <Check className="h-3.5 w-3.5" /> Accept
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDecision(r, 'rejected')}
                      >
                        <X className="h-3.5 w-3.5" /> Decline
                      </Button>
                    </>
                  ) : (
                    <Badge
                      variant={
                        r.status === 'accepted'
                          ? 'success'
                          : r.status === 'rejected'
                          ? 'danger'
                          : 'warning'
                      }
                      className="capitalize"
                    >
                      {r.status}
                    </Badge>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Faculty Directory */}
      {facultyProfiles.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="No faculty mentors listed yet"
          description="Verified faculty members who enable mentorship availability will appear here."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {facultyProfiles.map((f) => (
            <Card key={f.id} className="flex flex-col justify-between">
              <CardContent className="pt-5 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-maroon text-white font-semibold text-sm">
                    {getInitials(f.full_name)}
                  </div>
                  <div className="min-w-0">
                    <Link
                      href={`/profile/${f.id}`}
                      className="font-semibold hover:text-maroon truncate block"
                    >
                      {f.full_name}
                    </Link>
                    <p className="text-xs text-muted-foreground truncate">
                      {f.department?.name ?? f.specialization ?? 'Faculty'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {f.is_faculty_verified && (
                    <Badge variant="success">
                      <ShieldCheck className="h-3 w-3" /> Verified Faculty
                    </Badge>
                  )}
                  {f.mentorship_available && (
                    <Badge variant="maroon">Open to Mentoring</Badge>
                  )}
                </div>

                {f.mentorship_topics && (
                  <p className="text-xs text-foreground">
                    <strong>Topics:</strong> {f.mentorship_topics}
                  </p>
                )}
                {f.bio && (
                  <p className="text-xs text-muted-foreground line-clamp-3">
                    {f.bio}
                  </p>
                )}
              </CardContent>

              <div className="px-5 pb-5 pt-2 flex gap-2">
                <Link href={`/profile/${f.id}`} className="flex-1">
                  <Button variant="outline" size="sm" className="w-full">
                    Profile
                  </Button>
                </Link>
                {currentUser.id !== f.id && (
                  <Button
                    size="sm"
                    onClick={() => setSelectedFacultyId(f.id)}
                  >
                    Request Mentorship
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
