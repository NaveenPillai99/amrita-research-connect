import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import {
  MapPin,
  Building2,
  ExternalLink,
  Mail,
  ShieldCheck,
  BookOpen,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { requireVerifiedMember } from '@/lib/auth/session';
import { fetchEnrichedProfileById } from '@/lib/data/researchers';
import { getInitials } from '@/lib/utils';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ProfileActions } from '@/components/profile/ProfileActions';

export default async function ProfileDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user, profile: currentUser } = await requireVerifiedMember();
  if (!currentUser) redirect('/onboarding');

  const target = await fetchEnrichedProfileById(id);
  if (!target) notFound();

  const supabase = await createClient();
  const [{ data: connRow }, { data: projects }] = await Promise.all([
    supabase
      .from('connections')
      .select('status')
      .or(
        `and(requester_id.eq.${user.id},addressee_id.eq.${id}),and(requester_id.eq.${id},addressee_id.eq.${user.id})`
      )
      .maybeSingle(),
    supabase
      .from('projects')
      .select('id, title, research_domain, status')
      .eq('owner_id', id)
      .order('created_at', { ascending: false })
      .limit(5),
  ]);

  const externalLinks = [
    { label: 'GitHub', url: target.github_url },
    { label: 'LinkedIn', url: target.linkedin_url },
    { label: 'Google Scholar', url: target.scholar_url },
    { label: 'ORCID', url: target.orcid_url },
  ].filter((l) => Boolean(l.url));

  return (
    <AppShell profile={currentUser}>
      <div className="max-w-4xl mx-auto space-y-6">
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
              <div className="flex items-start gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-maroon text-white text-xl font-bold">
                  {getInitials(target.full_name)}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl font-bold">{target.full_name}</h1>
                    <Badge variant="maroon" className="capitalize">
                      {target.role}
                    </Badge>
                    {target.role === 'faculty' && target.is_faculty_verified && (
                      <Badge variant="success">
                        <ShieldCheck className="h-3 w-3" /> Verified Faculty
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    {[target.degree, target.specialization, target.academic_year]
                      .filter(Boolean)
                      .join(' · ') || 'Amrita Researcher'}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-muted-foreground">
                    {target.campus?.name && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" /> {target.campus.name}
                      </span>
                    )}
                    {target.department?.name && (
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="h-3.5 w-3.5" />{' '}
                        {target.department.name}
                      </span>
                    )}
                    {(target.privacy_show_email || user.id === target.id) && (
                      <span className="inline-flex items-center gap-1">
                        <Mail className="h-3.5 w-3.5" /> {target.email}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <ProfileActions
                currentUserId={user.id}
                currentUserName={currentUser.full_name}
                targetUserId={target.id}
                targetRole={target.role}
                connectionStatus={connRow?.status ?? null}
              />
            </div>

            {target.bio && (
              <p className="mt-5 text-sm leading-relaxed text-foreground border-t border-border pt-4">
                {target.bio}
              </p>
            )}

            {externalLinks.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {externalLinks.map((link) => (
                  <a
                    key={link.label}
                    href={link.url!}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-muted/50 px-3 py-1.5 text-xs font-medium text-foreground hover:border-maroon"
                  >
                    {link.label} <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Research Interests</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {(target.interests ?? []).length > 0 ? (
                target.interests!.map((i) => (
                  <Badge key={i.id} variant="maroon">
                    {i.name}
                  </Badge>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">
                  No research interests listed yet.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Technical Skills</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {(target.skills ?? []).length > 0 ? (
                target.skills!.map((s) => (
                  <Badge key={s.id} variant="default">
                    {s.name}
                  </Badge>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">
                  No skills listed yet.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {(target.research_experience ||
          target.publications_summary ||
          target.ongoing_projects_summary) && (
          <Card>
            <CardHeader>
              <CardTitle>Academic Background &amp; Publications</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              {target.research_experience && (
                <div>
                  <h4 className="font-semibold text-xs uppercase tracking-wider text-muted-foreground mb-1">
                    Research Experience
                  </h4>
                  <p className="whitespace-pre-line">
                    {target.research_experience}
                  </p>
                </div>
              )}
              {target.publications_summary && (
                <div>
                  <h4 className="font-semibold text-xs uppercase tracking-wider text-muted-foreground mb-1">
                    Publications
                  </h4>
                  <p className="whitespace-pre-line">
                    {target.publications_summary}
                  </p>
                </div>
              )}
              {target.ongoing_projects_summary && (
                <div>
                  <h4 className="font-semibold text-xs uppercase tracking-wider text-muted-foreground mb-1">
                    Ongoing Studies
                  </h4>
                  <p className="whitespace-pre-line">
                    {target.ongoing_projects_summary}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-maroon" /> Research Projects
            </CardTitle>
          </CardHeader>
          <CardContent>
            {projects && projects.length > 0 ? (
              <div className="space-y-3">
                {projects.map((p) => (
                  <Link
                    key={p.id}
                    href={`/projects/${p.id}`}
                    className="flex items-center justify-between rounded-xl border border-border p-3.5 hover:border-maroon/40 transition-colors"
                  >
                    <div>
                      <p className="font-medium text-sm">{p.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {p.research_domain}
                      </p>
                    </div>
                    <Badge variant="outline" className="capitalize">
                      {p.status.replace('_', ' ')}
                    </Badge>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No published projects yet.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
