'use client';

import React, { useMemo, useState } from 'react';
import {
  ThumbsUp,
  MessageSquare,
  Flag,
  Plus,
  Send,
  MessagesSquare,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { formatRelativeDate } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Select, Textarea } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { useToast } from '@/components/providers/ToastProvider';
import type { Discussion } from '@/types/database';

interface CommentItem {
  id: string;
  discussion_id: string;
  author_id: string;
  content: string;
  created_at: string;
  author?: { id: string; full_name: string } | null;
}

export function ForumClient({
  currentUserId,
  initialDiscussions,
  initialUpvotedIds,
  initialComments,
}: {
  currentUserId: string;
  initialDiscussions: Discussion[];
  initialUpvotedIds: string[];
  initialComments: CommentItem[];
}) {
  const { toast } = useToast();
  const [discussions, setDiscussions] =
    useState<Discussion[]>(initialDiscussions);
  const [upvoted, setUpvoted] = useState<Set<string>>(
    new Set(initialUpvotedIds)
  );
  const [comments, setComments] = useState<CommentItem[]>(initialComments);
  const [domainFilter, setDomainFilter] = useState('');
  const [showNew, setShowNew] = useState(false);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [domainTag, setDomainTag] = useState('Natural Language Processing');
  const [category, setCategory] =
    useState<Discussion['category']>('question');

  const [replyText, setReplyText] = useState<Record<string, string>>({});

  const domains = useMemo(() => {
    const s = new Set<string>();
    discussions.forEach((d) => s.add(d.domain_tag));
    return Array.from(s).sort();
  }, [discussions]);

  const filtered = useMemo(
    () =>
      discussions.filter((d) =>
        domainFilter ? d.domain_tag === domainFilter : true
      ),
    [discussions, domainFilter]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    const { data, error } = await supabase
      .from('discussions')
      .insert({
        author_id: currentUserId,
        title: title.trim(),
        content: content.trim(),
        domain_tag: domainTag.trim(),
        category,
      })
      .select('*, author:profiles!discussions_author_id_fkey(id, full_name)')
      .single();

    if (error || !data) {
      toast(error?.message || 'Failed to post discussion.', 'error');
      return;
    }
    setDiscussions((prev) => [data as unknown as Discussion, ...prev]);
    setTitle('');
    setContent('');
    setShowNew(false);
    toast('Discussion posted!', 'success');
  };

  const toggleUpvote = async (discId: string) => {
    const supabase = createClient();
    const has = upvoted.has(discId);
    if (has) {
      await supabase
        .from('discussion_upvotes')
        .delete()
        .eq('discussion_id', discId)
        .eq('user_id', currentUserId);
      setUpvoted((prev) => {
        const next = new Set(prev);
        next.delete(discId);
        return next;
      });
      setDiscussions((prev) =>
        prev.map((d) =>
          d.id === discId
            ? { ...d, upvotes_count: Math.max(0, d.upvotes_count - 1) }
            : d
        )
      );
    } else {
      await supabase
        .from('discussion_upvotes')
        .insert({ discussion_id: discId, user_id: currentUserId });
      setUpvoted((prev) => new Set(prev).add(discId));
      setDiscussions((prev) =>
        prev.map((d) =>
          d.id === discId ? { ...d, upvotes_count: d.upvotes_count + 1 } : d
        )
      );
    }
  };

  const handleReply = async (discId: string) => {
    const text = (replyText[discId] ?? '').trim();
    if (!text) return;
    const supabase = createClient();
    const { data, error } = await supabase
      .from('comments')
      .insert({
        discussion_id: discId,
        author_id: currentUserId,
        content: text,
      })
      .select('*, author:profiles!comments_author_id_fkey(id, full_name)')
      .single();

    if (error || !data) {
      toast(error?.message || 'Failed to post reply.', 'error');
      return;
    }
    setComments((prev) => [...prev, data as unknown as CommentItem]);
    setReplyText((prev) => ({ ...prev, [discId]: '' }));
    toast('Reply posted.', 'success');
  };

  const handleReport = async (discId: string) => {
    const reason = window.prompt('Reason for reporting this discussion:');
    if (!reason || reason.trim().length < 3) return;
    const supabase = createClient();
    await supabase.from('reports').insert({
      reporter_id: currentUserId,
      target_type: 'discussion',
      target_id: discId,
      reason: reason.trim(),
    });
    toast('Discussion reported for review.', 'info');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Research Discussion Forum
          </h1>
          <p className="text-sm text-muted-foreground">
            Ask methodology questions, share datasets, and announce conferences.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select
            className="w-52"
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
          >
            <option value="">All Research Domains</option>
            {domains.map((dom) => (
              <option key={dom} value={dom}>
                {dom}
              </option>
            ))}
          </Select>
          <Button size="sm" onClick={() => setShowNew(!showNew)}>
            <Plus className="h-4 w-4" /> New Thread
          </Button>
        </div>
      </div>

      {showNew && (
        <Card className="border-maroon">
          <CardHeader>
            <CardTitle>Start a Research Discussion</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-3">
              <Input
                required
                placeholder="Discussion title..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  required
                  placeholder="Domain tag (e.g., Natural Language Processing)"
                  value={domainTag}
                  onChange={(e) => setDomainTag(e.target.value)}
                />
                <Select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as Discussion['category'])
                  }
                >
                  <option value="question">Research Question</option>
                  <option value="methodology">Methodology</option>
                  <option value="resource">Academic Resource</option>
                  <option value="conference">Conference / CFP</option>
                  <option value="general">General</option>
                </Select>
              </div>
              <Textarea
                required
                placeholder="Share context, references, or questions..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
              />
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowNew(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm">
                  Publish Thread
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={MessagesSquare}
          title="No discussions yet"
          description="Start a thread to ask methodology questions or share conference opportunities."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((d) => {
            const discComments = comments.filter(
              (c) => c.discussion_id === d.id
            );
            const isUpvoted = upvoted.has(d.id);

            return (
              <Card key={d.id}>
                <CardContent className="pt-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="maroon">{d.domain_tag}</Badge>
                        <Badge variant="outline" className="capitalize">
                          {d.category}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          by {d.author?.full_name ?? 'Researcher'} ·{' '}
                          {formatRelativeDate(d.created_at)}
                        </span>
                      </div>
                      <h3 className="text-base font-bold">{d.title}</h3>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant={isUpvoted ? 'primary' : 'outline'}
                        onClick={() => toggleUpvote(d.id)}
                      >
                        <ThumbsUp className="h-3.5 w-3.5" /> {d.upvotes_count}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleReport(d.id)}
                        title="Report"
                      >
                        <Flag className="h-3.5 w-3.5 text-muted-foreground" />
                      </Button>
                    </div>
                  </div>

                  <p className="text-sm text-foreground whitespace-pre-line">
                    {d.content}
                  </p>

                  {/* Comments */}
                  <div className="border-t border-border pt-3 space-y-2.5">
                    <p className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                      <MessageSquare className="h-3.5 w-3.5" />
                      {discComments.length} Repl
                      {discComments.length === 1 ? 'y' : 'ies'}
                    </p>
                    {discComments.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-xl bg-muted/50 px-3.5 py-2.5 text-xs"
                      >
                        <span className="font-semibold text-foreground">
                          {c.author?.full_name ?? 'Member'}
                        </span>{' '}
                        <span className="text-muted-foreground">
                          · {formatRelativeDate(c.created_at)}
                        </span>
                        <p className="mt-1 text-foreground">{c.content}</p>
                      </div>
                    ))}
                    <div className="flex gap-2">
                      <Input
                        className="h-9 text-xs"
                        placeholder="Write a reply..."
                        value={replyText[d.id] ?? ''}
                        onChange={(e) =>
                          setReplyText((prev) => ({
                            ...prev,
                            [d.id]: e.target.value,
                          }))
                        }
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleReply(d.id)}
                      >
                        <Send className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
