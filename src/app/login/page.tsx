'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BookOpenCheck, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/providers/ToastProvider';

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        toast(error.message, 'error');
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('onboarding_completed, is_suspended')
        .single();

      if (profile?.is_suspended) {
        await supabase.auth.signOut();
        toast('Your account has been suspended. Contact an administrator.', 'error');
        return;
      }

      toast('Signed in successfully.', 'success');
      if (profile && !profile.onboarding_completed) {
        router.push('/onboarding');
      } else {
        router.push('/dashboard');
      }
      router.refresh();
    } catch {
      toast('Unable to sign in. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-maroon text-white">
              <BookOpenCheck className="h-5 w-5" />
            </div>
            <span className="text-xl font-bold text-foreground">
              Amrita Research Connect
            </span>
          </Link>
          <p className="mt-2 text-sm text-muted-foreground">
            Connect. Collaborate. Innovate.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Sign in to your account</CardTitle>
            <p className="text-sm text-muted-foreground">
              Use your verified Amrita university email address.
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5">
                  University Email
                </label>
                <Input
                  type="email"
                  required
                  placeholder="name@cb.students.amrita.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-sm font-medium">Password</label>
                  <Link
                    href="/forgot-password"
                    className="text-xs font-medium text-maroon hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <Input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Sign In
              </Button>
            </form>

            <p className="mt-5 text-center text-sm text-muted-foreground">
              New to Amrita Research Connect?{' '}
              <Link
                href="/register"
                className="font-semibold text-maroon hover:underline"
              >
                Create an account
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
