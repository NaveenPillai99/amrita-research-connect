export type UserRole = 'student' | 'faculty' | 'admin';

export type AvailabilityStatus =
  | 'available'
  | 'busy'
  | 'open_to_mentoring'
  | 'unavailable';

export type ProfileVisibility = 'verified_members' | 'campus_only' | 'private';

export interface NotificationPreferences {
  connections: boolean;
  projects: boolean;
  mentorship: boolean;
  messages: boolean;
  tasks: boolean;
  deadlines: boolean;
}

export interface Campus {
  id: string;
  name: string;
  code: string;
  city: string;
  state: string;
  is_active: boolean;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  campus_id: string | null;
  description: string | null;
  is_active: boolean;
}

export interface ResearchInterest {
  id: string;
  name: string;
  domain: string;
}

export interface Skill {
  id: string;
  name: string;
  category: string;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  role: UserRole;
  is_verified_email: boolean;
  is_faculty_verified: boolean;
  is_suspended: boolean;
  campus_id: string | null;
  department_id: string | null;
  degree: string | null;
  specialization: string | null;
  academic_year: string | null;
  bio: string | null;
  research_experience: string | null;
  publications_summary: string | null;
  ongoing_projects_summary: string | null;
  github_url: string | null;
  linkedin_url: string | null;
  scholar_url: string | null;
  orcid_url: string | null;
  availability_status: AvailabilityStatus;
  mentorship_available: boolean;
  mentorship_topics: string | null;
  privacy_profile_visibility: ProfileVisibility;
  privacy_show_email: boolean;
  notification_preferences: NotificationPreferences;
  onboarding_completed: boolean;
  profile_completion: number;
  created_at: string;
  updated_at: string;
  campus?: Campus | null;
  department?: Department | null;
  interests?: ResearchInterest[];
  skills?: (Skill & { proficiency?: string })[];
}

export type ProjectStatus = 'recruiting' | 'in_progress' | 'completed' | 'archived';

export interface Project {
  id: string;
  owner_id: string;
  mentor_id: string | null;
  title: string;
  description: string;
  research_domain: string;
  problem_statement: string;
  objectives: string;
  required_skills: string[];
  required_team_size: number;
  application_deadline: string | null;
  status: ProjectStatus;
  campus_id: string | null;
  department_id: string | null;
  created_at: string;
  updated_at: string;
  owner?: Profile | null;
  mentor?: Profile | null;
  campus?: Campus | null;
  department?: Department | null;
  member_count?: number;
}

export type TaskStatus = 'todo' | 'in_progress' | 'completed';
export type TaskPriority = 'low' | 'medium' | 'high';

export interface Task {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assignee_id: string | null;
  created_by: string | null;
  due_date: string | null;
  position: number;
  created_at: string;
  updated_at: string;
  assignee?: Profile | null;
}

export interface Milestone {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  target_date: string | null;
  is_completed: boolean;
  completed_at: string | null;
  created_at: string;
}

export interface ProjectResource {
  id: string;
  project_id: string;
  uploaded_by: string | null;
  resource_type: 'note' | 'dataset' | 'paper' | 'document';
  title: string;
  content: string | null;
  url: string | null;
  file_path: string | null;
  created_at: string;
  uploader?: Profile | null;
}

export interface Discussion {
  id: string;
  author_id: string;
  title: string;
  content: string;
  domain_tag: string;
  category: 'question' | 'methodology' | 'resource' | 'conference' | 'general';
  upvotes_count: number;
  is_pinned: boolean;
  is_locked: boolean;
  created_at: string;
  updated_at: string;
  author?: Profile | null;
  comment_count?: number;
  user_has_upvoted?: boolean;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

export interface CollaboratorMatch {
  profile: Profile;
  matchScore: number;
  mode: 'semantic_pgvector' | 'keyword_fallback';
  sharedInterests: string[];
  complementarySkills: string[];
  reasons: string[];
}
