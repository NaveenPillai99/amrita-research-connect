'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/providers/ToastProvider';

export function DeleteAccountButton() {
  const router = useRouter();
  const { toast } = useToast();
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    const confirmed = window.confirm(
      'Are you sure you want to permanently delete your account and all associated research data? This action cannot be undone.'
    );
    if (!confirmed) return;

    setDeleting(true);
    try {
      const res = await fetch('/api/account', { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Failed to delete account.', 'error');
        return;
      }
      const supabase = createClient();
      await supabase.auth.signOut();
      toast('Account permanently deleted.', 'info');
      router.push('/');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Card className="border-red-200 dark:border-red-900">
      <CardHeader>
        <CardTitle className="text-red-600">Danger Zone &amp; Data Privacy</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          Permanently remove your profile, connections, and account credentials
          from Amrita Research Connect.
        </p>
        <Button
          variant="danger"
          size="sm"
          onClick={handleDelete}
          disabled={deleting}
          className="shrink-0"
        >
          {deleting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Trash2 className="h-4 w-4" />
          )}
          Delete Account
        </Button>
      </CardContent>
    </Card>
  );
}
