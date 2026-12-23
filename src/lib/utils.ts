import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Profile } from '@/types/database';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function calculateProfileCompletion(profile: Partial<Profile> & {
  interestsCount?: number;
  skillsCount?: number;
}): number {
  const checks = [
    Boolean(profile.full_name?.trim()),
    Boolean(profile.campus_id),
    Boolean(profile.department_id),
    Boolean(profile.degree?.trim()),
    Boolean(profile.specialization?.trim()),
    Boolean(profile.academic_year?.trim()),
    Boolean(profile.bio?.trim() && profile.bio.trim().length >= 20),
    Boolean((profile.interestsCount ?? profile.interests?.length ?? 0) > 0),
    Boolean((profile.skillsCount ?? profile.skills?.length ?? 0) > 0),
    Boolean(
      profile.github_url ||
        profile.linkedin_url ||
        profile.scholar_url ||
        profile.orcid_url ||
        profile.research_experience
    ),
  ];

  const completed = checks.filter(Boolean).length;
  return Math.round((completed / checks.length) * 100);
}

export function formatRelativeDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getInitials(name: string | null | undefined): string {
  if (!name) return 'AR';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function sanitizeText(input: string): string {
  return input.replace(/[<>]/g, '').trim();
}
