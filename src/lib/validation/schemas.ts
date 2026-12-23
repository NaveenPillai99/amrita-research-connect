import { z } from 'zod';

export const registerSchema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters').max(120),
  email: z.string().email('Enter a valid university email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100),
  role: z.enum(['student', 'faculty']),
});

export const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const profileUpdateSchema = z.object({
  full_name: z.string().min(2).max(120),
  campus_id: z.string().uuid().nullable().optional(),
  department_id: z.string().uuid().nullable().optional(),
  degree: z.string().max(100).nullable().optional(),
  specialization: z.string().max(160).nullable().optional(),
  academic_year: z.string().max(60).nullable().optional(),
  bio: z.string().max(1500).nullable().optional(),
  research_experience: z.string().max(2000).nullable().optional(),
  publications_summary: z.string().max(2000).nullable().optional(),
  ongoing_projects_summary: z.string().max(2000).nullable().optional(),
  github_url: z.string().url().or(z.literal('')).nullable().optional(),
  linkedin_url: z.string().url().or(z.literal('')).nullable().optional(),
  scholar_url: z.string().url().or(z.literal('')).nullable().optional(),
  orcid_url: z.string().url().or(z.literal('')).nullable().optional(),
  availability_status: z.enum([
    'available',
    'busy',
    'open_to_mentoring',
    'unavailable',
  ]),
  mentorship_available: z.boolean().optional(),
  mentorship_topics: z.string().max(500).nullable().optional(),
  privacy_profile_visibility: z.enum([
    'verified_members',
    'campus_only',
    'private',
  ]),
  privacy_show_email: z.boolean(),
});

export const projectCreateSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters').max(180),
  description: z.string().min(20, 'Description must be at least 20 characters').max(3000),
  research_domain: z.string().min(2, 'Research domain is required').max(120),
  problem_statement: z.string().min(15, 'Problem statement is required').max(2500),
  objectives: z.string().min(15, 'Research objectives are required').max(2500),
  required_skills: z.array(z.string().min(1)).min(1, 'Add at least one required skill'),
  required_team_size: z.number().int().min(1).max(50),
  application_deadline: z.string().nullable().optional(),
  campus_id: z.string().uuid().nullable().optional(),
  department_id: z.string().uuid().nullable().optional(),
  mentor_id: z.string().uuid().nullable().optional(),
  status: z.enum(['recruiting', 'in_progress', 'completed', 'archived']).default('recruiting'),
});

export const taskCreateSchema = z.object({
  project_id: z.string().uuid(),
  title: z.string().min(2).max(200),
  description: z.string().max(1500).nullable().optional(),
  status: z.enum(['todo', 'in_progress', 'completed']).default('todo'),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  assignee_id: z.string().uuid().nullable().optional(),
  due_date: z.string().nullable().optional(),
});

export const milestoneCreateSchema = z.object({
  project_id: z.string().uuid(),
  title: z.string().min(2).max(200),
  description: z.string().max(1000).nullable().optional(),
  target_date: z.string().nullable().optional(),
});

export const discussionCreateSchema = z.object({
  title: z.string().min(5).max(200),
  content: z.string().min(15).max(5000),
  domain_tag: z.string().min(2).max(100),
  category: z.enum(['question', 'methodology', 'resource', 'conference', 'general']),
});

export const reportCreateSchema = z.object({
  target_type: z.enum(['user', 'project', 'discussion', 'comment', 'message']),
  target_id: z.string().uuid(),
  reason: z.string().min(3).max(200),
  details: z.string().max(1500).optional(),
});
