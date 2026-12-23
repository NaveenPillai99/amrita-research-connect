import { describe, it, expect } from 'vitest';
import { isAllowedUniversityEmail } from '@/lib/auth/domains';
import { calculateProfileCompletion } from '@/lib/utils';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { computeKeywordMatch } from '@/lib/ai/matching';
import { projectCreateSchema, registerSchema } from '@/lib/validation/schemas';
import type { Profile } from '@/types/database';

describe('University Email Domain Validation', () => {
  it('accepts approved Amrita domains', () => {
    expect(isAllowedUniversityEmail('aarav@cb.students.amrita.edu')).toBe(true);
    expect(isAllowedUniversityEmail('faculty@amrita.edu')).toBe(true);
    expect(isAllowedUniversityEmail('student@am.students.amrita.edu')).toBe(true);
  });

  it('rejects non-university domains', () => {
    expect(isAllowedUniversityEmail('user@gmail.com')).toBe(false);
    expect(isAllowedUniversityEmail('attacker@amrita.edu.evil.com')).toBe(false);
    expect(isAllowedUniversityEmail('invalid-email')).toBe(false);
  });
});

describe('Profile Completion Calculator', () => {
  it('computes 0% for empty profile and 100% for complete profile', () => {
    expect(calculateProfileCompletion({})).toBe(0);
    expect(
      calculateProfileCompletion({
        full_name: 'Aarav Nair',
        campus_id: 'c1',
        department_id: 'd1',
        degree: 'B.Tech',
        specialization: 'AI',
        academic_year: '4th Year',
        bio: 'Researching Aspect-Based Sentiment Analysis for Dravidian languages.',
        interestsCount: 2,
        skillsCount: 3,
        github_url: 'https://github.com/aarav',
      })
    ).toBe(100);
  });
});

describe('Rate Limiter', () => {
  it('blocks requests exceeding the window limit', () => {
    const key = `test-key-${Date.now()}`;
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(false);
  });
});

describe('AI Collaborator Matching Fallback', () => {
  it('matches Aspect-Based Sentiment Analysis researcher with NLP/Multilingual/Transformers peer', () => {
    const baseProfile: Profile = {
      id: 'u1',
      email: 'u1@cb.students.amrita.edu',
      full_name: 'Aarav',
      avatar_url: null,
      role: 'student',
      is_verified_email: true,
      is_faculty_verified: false,
      is_suspended: false,
      campus_id: 'c1',
      department_id: 'd1',
      degree: 'B.Tech',
      specialization: 'Aspect-Based Sentiment Analysis',
      academic_year: '4th Year',
      bio: 'Working on Aspect-Based Sentiment Analysis in low-resource languages.',
      research_experience: null,
      publications_summary: null,
      ongoing_projects_summary: null,
      github_url: null,
      linkedin_url: null,
      scholar_url: null,
      orcid_url: null,
      availability_status: 'available',
      mentorship_available: false,
      mentorship_topics: null,
      privacy_profile_visibility: 'verified_members',
      privacy_show_email: false,
      notification_preferences: {
        connections: true,
        projects: true,
        mentorship: true,
        messages: true,
        tasks: true,
        deadlines: true,
      },
      onboarding_completed: true,
      profile_completion: 90,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      interests: [
        { id: 'i1', name: 'Aspect-Based Sentiment Analysis', domain: 'NLP' },
      ],
      skills: [{ id: 's1', name: 'Python', category: 'Programming' }],
    };

    const nlpCandidate: Profile = {
      ...baseProfile,
      id: 'u2',
      full_name: 'Meera',
      specialization: 'Multilingual Machine Learning & Transformers',
      bio: 'Specializing in NLP, transformer models, and linguistic data annotation.',
      interests: [
        { id: 'i2', name: 'Multilingual Machine Learning', domain: 'NLP' },
      ],
      skills: [
        { id: 's2', name: 'Hugging Face Transformers', category: 'AI/ML' },
        { id: 's3', name: 'Data Annotation & Corpus Design', category: 'NLP' },
      ],
    };

    const unrelatedCandidate: Profile = {
      ...baseProfile,
      id: 'u3',
      full_name: 'Vikram',
      specialization: 'Power Electronics',
      bio: 'Designing high-voltage DC-DC converters.',
      interests: [
        { id: 'i3', name: 'Sustainable Smart Grids', domain: 'Energy' },
      ],
      skills: [{ id: 's4', name: 'MATLAB', category: 'Simulation' }],
    };

    const nlpMatch = computeKeywordMatch(baseProfile, nlpCandidate);
    const unrelatedMatch = computeKeywordMatch(baseProfile, unrelatedCandidate);

    expect(nlpMatch.matchScore).toBeGreaterThan(unrelatedMatch.matchScore);
    expect(nlpMatch.complementarySkills).toContain('Hugging Face Transformers');
    expect(nlpMatch.mode).toBe('keyword_fallback');
  });
});

describe('Zod Validation Schemas', () => {
  it('validates registration and project payloads', () => {
    expect(
      registerSchema.safeParse({
        fullName: 'Aarav Nair',
        email: 'aarav@cb.students.amrita.edu',
        password: 'Password123!',
        role: 'student',
      }).success
    ).toBe(true);

    expect(
      projectCreateSchema.safeParse({
        title: 'Indic-ABSA Benchmark',
        description: 'Building a multilingual aspect-based sentiment dataset.',
        research_domain: 'Natural Language Processing',
        problem_statement: 'Existing datasets lack Dravidian code-mixed text.',
        objectives: 'Curate 5000 sentences and evaluate transformer models.',
        required_skills: ['Python', 'PyTorch'],
        required_team_size: 4,
      }).success
    ).toBe(true);
  });
});
