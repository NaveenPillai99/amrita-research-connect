'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { formatRelativeDate } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { useToast } from '@/components/providers/ToastProvider';
import type { NotificationItem, NotificationPreferences } from '@/types/database';

export function NotificationsClient({
  userId,
  initialNotifications,
  initialPrefs,
}: {
  userId: string;
  initialNotifications: NotificationItem[];
  initialPrefs: NotificationPreferences;
}) {
  const { toast } = useToast();
  const [items, setItems] = useState(initialNotifications);
  const [prefs, setPrefs] = useState(initialPrefs);

  const markAllRead = async () => {
    const supabase = createClient();
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('is_read', false);
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    toast('All notifications marked as read.', 'success');
  };

  const markOneRead = async (id: string) => {
    const supabase = createClient();
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id);
    setItems((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
  };

  const togglePref = async (key: keyof NotificationPreferences) => {
    const updated = { ...prefs, [key]: !prefs[key] };
    setPrefs(updated);
    const supabase = createClient();
    await supabase
      .from('profiles')
      .update({ notification_preferences: updated })
      .eq('id', userId);
    toast('Notification preferences updated.', 'info');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
          <p className="text-sm text-muted-foreground">
            Stay updated on connections, applications, mentorship, and tasks.
          </p>
        </div>
        {items.some((n) => !n.is_read) && (
          <Button variant="outline" size="sm" onClick={markAllRead}>
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </Button>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Notification Preferences</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          {(
            [
              ['connections', 'Connections'],
              ['projects', 'Project Applications'],
              ['mentorship', 'Mentorship Requests'],
              ['messages', 'Direct Messages'],
              ['tasks', 'Assigned Tasks'],
              ['deadlines', 'Upcoming Deadlines'],
            ] as [keyof NotificationPreferences, string][]
          ).map(([key, label]) => (
            <label
              key={key}
              className="flex items-center gap-2 text-sm cursor-pointer"
            >
              <input
                type="checkbox"
                checked={prefs[key]}
                onChange={() => togglePref(key)}
                className="rounded border-border text-maroon"
              />
              {label}
            </label>
          ))}
        </CardContent>
      </Card>

      {items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description="Notifications for connection requests, project applications, tasks, and messages will appear here."
        />
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => (
            <div
              key={n.id}
              onClick={() => !n.is_read && markOneRead(n.id)}
              className={`rounded-2xl border p-4 transition-colors cursor-pointer ${
                n.is_read
                  ? 'border-border bg-card'
                  : 'border-maroon-border bg-maroon-soft/60'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">{n.title}</p>
                  {n.body && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {n.body}
                    </p>
                  )}
                  {n.link && (
                    <Link
                      href={n.link}
                      className="text-xs font-medium text-maroon hover:underline mt-1.5 inline-block"
                    >
                      View details &rarr;
                    </Link>
                  )}
                </div>
                <span className="text-[11px] text-muted-foreground shrink-0">
                  {formatRelativeDate(n.created_at)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
