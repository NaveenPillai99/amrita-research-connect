'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { BookOpenCheck, CheckCircle2, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { isAllowedUniversityEmail } from '@/lib/auth/domains';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/providers/ToastProvider';

export default function RegisterPage() {
  const { toast } = useToast();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'student' | 'faculty'>('student');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();

    if (!isAllowedUniversityEmail(cleanEmail)) {
      toast(
        'Please use an approved Amrita university email domain (e.g., @amrita.edu or @cb.students.amrita.edu).',
        'error'
      );
      return;
    }

    if (password.length < 8) {
      toast('Password must be at least 8 characters.', 'error');
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=/onboarding`;
      const { error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo: redirectTo,
          data: {
            full_name: fullName.trim(),
            role,
          },
        },
      });

      if (error) {
        toast(error.message, 'error');
        return;
      }

      setSubmitted(true);
      toast('Verification email sent! Check your university inbox.', 'success');
    } catch {
      toast('Registration failed. Please try again.', 'error');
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
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Create your academic account</CardTitle>
            <p className="text-sm text-muted-foreground">
              Verified Amrita students and faculty only.
            </p>
          </CardHeader>
          <CardContent>
            {submitted ? (
              <div className="text-center py-6 space-y-3">
                <CheckCircle2 className="h-12 w-12 text-emerald-600 mx-auto" />
                <h3 className="text-base font-semibold">
                  Verify your university email
                </h3>
                <p className="text-sm text-muted-foreground">
                  We sent a confirmation link to{' '}
                  <span className="font-medium text-foreground">{email}</span>.
                  Click the link to activate your account and complete your
                  research profile.
                </p>
                <Link
                  href="/login"
                  className="inline-block text-sm font-semibold text-maroon hover:underline pt-2"
                >
                  Return to Sign In
                </Link>
              </div>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5">
                    Full Name
                  </label>
                  <Input
                    required
                    placeholder="e.g., Aarav Nair"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>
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
                  <label className="block text-sm font-medium mb-1.5">
                    Academic Role
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {(['student', 'faculty'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setRole(r)}
                        className={`rounded-xl border px-3.5 py-2.5 text-sm font-medium capitalize transition-colors cursor-pointer ${
                          role === r
                            ? 'border-maroon bg-maroon-soft text-maroon'
                            : 'border-border bg-card text-muted-foreground hover:bg-muted'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                  {role === 'faculty' && (
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      Faculty accounts undergo administrator verification before
                      supervising teams.
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">
                    Password
                  </label>
                  <Input
                    type="password"
                    required
                    minLength={8}
                    placeholder="Minimum 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  Register Account
                </Button>
              </form>
            )}

            <p className="mt-5 text-center text-sm text-muted-foreground">
              Already have an account?{' '}
              <Link
                href="/login"
                className="font-semibold text-maroon hover:underline"
              >
                Sign in
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
