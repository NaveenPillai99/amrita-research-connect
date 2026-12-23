'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, X, MessageSquare, Users, ShieldBan } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { getInitials } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { useToast } from '@/components/providers/ToastProvider';

export interface ConnectionRecord {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: string;
  created_at: string;
  other: {
    id: string;
    full_name: string;
    role: string;
    specialization: string | null;
  };
}

export function ConnectionsClient({
  currentUserId,
  currentUserName,
  initialConnections,
}: {
  currentUserId: string;
  currentUserName: string;
  initialConnections: ConnectionRecord[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [items, setItems] = useState(initialConnections);

  const incoming = items.filter(
    (c) => c.status === 'pending' && c.addressee_id === currentUserId
  );
  const outgoing = items.filter(
    (c) => c.status === 'pending' && c.requester_id === currentUserId
  );
  const accepted = items.filter((c) => c.status === 'accepted');

  const updateStatus = async (
    connId: string,
    otherId: string,
    newStatus: 'accepted' | 'rejected' | 'blocked'
  ) => {
    const supabase = createClient();
    const { error } = await supabase
      .from('connections')
      .update({ status: newStatus })
      .eq('id', connId);

    if (error) {
      toast(error.message, 'error');
      return;
    }

    if (newStatus === 'accepted') {
      await supabase.from('notifications').insert({
        user_id: otherId,
        type: 'connection_accepted',
        title: 'Connection Request Accepted',
        body: `${currentUserName} accepted your connection request.`,
        link: `/profile/${currentUserId}`,
      });
    }

    setItems((prev) =>
      prev.map((c) => (c.id === connId ? { ...c, status: newStatus } : c))
    );
    toast(
      newStatus === 'accepted'
        ? 'Connection accepted!'
        : newStatus === 'blocked'
        ? 'User blocked.'
        : 'Request declined.',
      newStatus === 'accepted' ? 'success' : 'info'
    );
  };

  const openDirectChat = async (otherId: string) => {
    const supabase = createClient();
    const { data: myConvs } = await supabase
      .from('conversation_members')
      .select('conversation_id, conversation:conversations(id, type)')
      .eq('user_id', currentUserId);

    const directIds = (myConvs ?? [])
      .filter(
        (c: { conversation: { type?: string } | { type?: string }[] | null }) => {
          const conv = Array.isArray(c.conversation)
            ? c.conversation[0]
            : c.conversation;
          return conv?.type === 'direct';
        }
      )
      .map((c: { conversation_id: string }) => c.conversation_id);

    let convId: string | null = null;
    if (directIds.length > 0) {
      const { data: shared } = await supabase
        .from('conversation_members')
        .select('conversation_id')
        .in('conversation_id', directIds)
        .eq('user_id', otherId)
        .limit(1);
      convId = shared?.[0]?.conversation_id ?? null;
    }

    if (!convId) {
      const { data: created } = await supabase
        .from('conversations')
        .insert({ type: 'direct' })
        .select('id')
        .single();
      if (created) {
        await supabase.from('conversation_members').insert([
          { conversation_id: created.id, user_id: currentUserId },
          { conversation_id: created.id, user_id: otherId },
        ]);
        convId = created.id;
      }
    }

    if (convId) router.push(`/messages?c=${convId}`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Connections</h1>
        <p className="text-sm text-muted-foreground">
          Manage your research network, incoming requests, and direct messaging
          access.
        </p>
      </div>

      {incoming.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Incoming Requests ({incoming.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {incoming.map((c) => (
              <div
                key={c.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border p-3.5"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-maroon text-white text-xs font-bold">
                    {getInitials(c.other.full_name)}
                  </div>
                  <div>
                    <Link
                      href={`/profile/${c.other.id}`}
                      className="font-semibold text-sm hover:text-maroon"
                    >
                      {c.other.full_name}
                    </Link>
                    <p className="text-xs text-muted-foreground capitalize">
                      {c.other.role}
                      {c.other.specialization
                        ? ` · ${c.other.specialization}`
                        : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    onClick={() => updateStatus(c.id, c.other.id, 'accepted')}
                  >
                    <Check className="h-4 w-4" /> Accept
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => updateStatus(c.id, c.other.id, 'rejected')}
                  >
                    <X className="h-4 w-4" /> Decline
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Connected Researchers ({accepted.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {accepted.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No accepted connections yet"
              description="Discover researchers across campuses and send connection requests to start collaborating."
              action={
                <Link href="/discover">
                  <Button size="sm">Discover Researchers</Button>
                </Link>
              }
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {accepted.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border p-3.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-maroon-soft text-maroon text-xs font-bold border border-maroon-border">
                      {getInitials(c.other.full_name)}
                    </div>
                    <div className="min-w-0">
                      <Link
                        href={`/profile/${c.other.id}`}
                        className="font-semibold text-sm hover:text-maroon truncate block"
                      >
                        {c.other.full_name}
                      </Link>
                      <p className="text-xs text-muted-foreground capitalize truncate">
                        {c.other.role}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openDirectChat(c.other.id)}
                    >
                      <MessageSquare className="h-3.5 w-3.5" /> Message
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      title="Block user"
                      onClick={() => updateStatus(c.id, c.other.id, 'blocked')}
                    >
                      <ShieldBan className="h-3.5 w-3.5 text-muted-foreground" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {outgoing.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Sent Requests ({outgoing.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {outgoing.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between rounded-xl border border-border p-3"
              >
                <Link
                  href={`/profile/${c.other.id}`}
                  className="text-sm font-medium hover:text-maroon"
                >
                  {c.other.full_name}
                </Link>
                <Badge variant="warning">Pending</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
