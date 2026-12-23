'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  UserPlus,
  MessageSquare,
  Check,
  Flag,
  GraduationCap,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/providers/ToastProvider';

interface ProfileActionsProps {
  currentUserId: string;
  currentUserName: string;
  targetUserId: string;
  targetRole: string;
  connectionStatus: string | null;
}

export function ProfileActions({
  currentUserId,
  currentUserName,
  targetUserId,
  targetRole,
  connectionStatus: initialStatus,
}: ProfileActionsProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [status, setStatus] = useState(initialStatus);
  const [busy, setBusy] = useState(false);

  if (currentUserId === targetUserId) {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={() => router.push('/settings')}
      >
        Edit My Profile
      </Button>
    );
  }

  const handleConnect = async () => {
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from('connections').insert({
        requester_id: currentUserId,
        addressee_id: targetUserId,
        status: 'pending',
      });
      if (error) {
        toast(error.message, 'error');
        return;
      }
      await supabase.from('notifications').insert({
        user_id: targetUserId,
        type: 'connection_request',
        title: 'New Connection Request',
        body: `${currentUserName} sent you a connection request.`,
        link: '/connections',
      });
      setStatus('pending');
      toast('Connection request sent!', 'success');
    } finally {
      setBusy(false);
    }
  };

  const handleStartMessage = async () => {
    setBusy(true);
    try {
      const supabase = createClient();
      // Find existing direct conversation shared by both users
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

      let existingConvId: string | null = null;
      if (directIds.length > 0) {
        const { data: shared } = await supabase
          .from('conversation_members')
          .select('conversation_id')
          .in('conversation_id', directIds)
          .eq('user_id', targetUserId)
          .limit(1);
        existingConvId = shared?.[0]?.conversation_id ?? null;
      }

      if (!existingConvId) {
        const { data: newConv, error } = await supabase
          .from('conversations')
          .insert({ type: 'direct' })
          .select('id')
          .single();
        if (error || !newConv) {
          toast('Could not open conversation.', 'error');
          return;
        }
        await supabase.from('conversation_members').insert([
          { conversation_id: newConv.id, user_id: currentUserId },
          { conversation_id: newConv.id, user_id: targetUserId },
        ]);
        existingConvId = newConv.id;
      }

      router.push(`/messages?c=${existingConvId}`);
    } finally {
      setBusy(false);
    }
  };

  const handleReport = async () => {
    const reason = window.prompt('Reason for reporting this user:');
    if (!reason || reason.trim().length < 3) return;
    const supabase = createClient();
    const { error } = await supabase.from('reports').insert({
      reporter_id: currentUserId,
      target_type: 'user',
      target_id: targetUserId,
      reason: reason.trim(),
    });
    if (error) {
      toast(error.message, 'error');
      return;
    }
    toast('Report submitted for administrator review.', 'info');
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {status === 'accepted' ? (
        <>
          <Badge variant="success" className="px-3 py-1.5">
            <Check className="h-3.5 w-3.5" /> Connected
          </Badge>
          <Button size="sm" onClick={handleStartMessage} disabled={busy}>
            <MessageSquare className="h-4 w-4" /> Message
          </Button>
        </>
      ) : status === 'pending' ? (
        <Badge variant="warning" className="px-3 py-1.5">
          Request Pending
        </Badge>
      ) : (
        <Button size="sm" onClick={handleConnect} disabled={busy}>
          <UserPlus className="h-4 w-4" /> Connect
        </Button>
      )}

      {targetRole === 'faculty' && (
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.push(`/mentors?faculty=${targetUserId}`)}
        >
          <GraduationCap className="h-4 w-4" /> Request Mentorship
        </Button>
      )}

      <Button
        variant="ghost"
        size="sm"
        onClick={handleReport}
        title="Report user"
      >
        <Flag className="h-4 w-4 text-muted-foreground" />
      </Button>
    </div>
  );
}
