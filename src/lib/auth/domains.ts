const DEFAULT_ALLOWED_DOMAINS = [
  'amrita.edu',
  'cb.students.amrita.edu',
  'am.students.amrita.edu',
  'bl.students.amrita.edu',
  'ch.students.amrita.edu',
  'cb.amrita.edu',
  'am.amrita.edu',
  'bl.amrita.edu',
  'ch.amrita.edu',
];

export function getConfiguredAllowedDomains(): string[] {
  const envDomains = process.env.ALLOWED_EMAIL_DOMAINS;
  if (!envDomains) return DEFAULT_ALLOWED_DOMAINS;
  const parsed = envDomains
    .split(',')
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);
  return parsed.length > 0 ? parsed : DEFAULT_ALLOWED_DOMAINS;
}

export function extractEmailDomain(email: string): string {
  const parts = email.trim().toLowerCase().split('@');
  return parts.length === 2 ? parts[1] : '';
}

export function isAllowedUniversityEmail(
  email: string,
  allowedDomains?: string[]
): boolean {
  const domain = extractEmailDomain(email);
  if (!domain) return false;
  const list = allowedDomains ?? getConfiguredAllowedDomains();
  return list.includes(domain);
}
