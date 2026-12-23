-- Amrita Research Connect: Row Level Security (RLS) Policies

-- Helper security functions (SECURITY DEFINER to avoid recursive RLS)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND is_suspended = FALSE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_verified_member()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND is_verified_email = TRUE
      AND is_suspended = FALSE
  );
$$;

CREATE OR REPLACE FUNCTION public.current_user_campus_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT campus_id FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_project_member(p_project_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.project_members
    WHERE project_id = p_project_id AND user_id = auth.uid()
  ) OR EXISTS (
    SELECT 1 FROM public.projects
    WHERE id = p_project_id AND (owner_id = auth.uid() OR mentor_id = auth.uid())
  );
$$;

CREATE OR REPLACE FUNCTION public.is_project_owner_or_mentor(p_project_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.projects
    WHERE id = p_project_id AND (owner_id = auth.uid() OR mentor_id = auth.uid())
  );
$$;

CREATE OR REPLACE FUNCTION public.is_conversation_member(p_conversation_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.conversation_members
    WHERE conversation_id = p_conversation_id AND user_id = auth.uid()
  );
$$;

-- Enable RLS on all tables
ALTER TABLE public.allowed_email_domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.research_interests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_interests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_embeddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentorship_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discussions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discussion_upvotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Reference / Taxonomy tables (readable by anyone or verified members, writable by admin)
CREATE POLICY "allowed_domains_select" ON public.allowed_email_domains FOR SELECT USING (TRUE);
CREATE POLICY "allowed_domains_admin" ON public.allowed_email_domains FOR ALL USING (public.is_admin());

CREATE POLICY "campuses_select" ON public.campuses FOR SELECT USING (TRUE);
CREATE POLICY "campuses_admin" ON public.campuses FOR ALL USING (public.is_admin());

CREATE POLICY "departments_select" ON public.departments FOR SELECT USING (TRUE);
CREATE POLICY "departments_admin" ON public.departments FOR ALL USING (public.is_admin());

CREATE POLICY "interests_select" ON public.research_interests FOR SELECT USING (TRUE);
CREATE POLICY "interests_insert_verified" ON public.research_interests FOR INSERT WITH CHECK (public.is_verified_member());
CREATE POLICY "interests_admin" ON public.research_interests FOR ALL USING (public.is_admin());

CREATE POLICY "skills_select" ON public.skills FOR SELECT USING (TRUE);
CREATE POLICY "skills_insert_verified" ON public.skills FOR INSERT WITH CHECK (public.is_verified_member());
CREATE POLICY "skills_admin" ON public.skills FOR ALL USING (public.is_admin());

-- Profiles
CREATE POLICY "profiles_select" ON public.profiles FOR SELECT USING (
  auth.uid() = id
  OR public.is_admin()
  OR (
    public.is_verified_member()
    AND is_suspended = FALSE
    AND (
      privacy_profile_visibility = 'verified_members'
      OR (privacy_profile_visibility = 'campus_only' AND campus_id = public.current_user_campus_id())
    )
  )
);

CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT WITH CHECK (
  auth.uid() = id
  AND role IN ('student', 'faculty')
  AND is_faculty_verified = FALSE
  AND is_suspended = FALSE
);

CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE USING (
  auth.uid() = id OR public.is_admin()
) WITH CHECK (
  auth.uid() = id OR public.is_admin()
);

CREATE POLICY "profiles_delete_own_or_admin" ON public.profiles FOR DELETE USING (
  auth.uid() = id OR public.is_admin()
);

-- User Interests & Skills
CREATE POLICY "user_interests_select" ON public.user_interests FOR SELECT USING (public.is_verified_member() OR auth.uid() = user_id);
CREATE POLICY "user_interests_manage" ON public.user_interests FOR ALL USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "user_skills_select" ON public.user_skills FOR SELECT USING (public.is_verified_member() OR auth.uid() = user_id);
CREATE POLICY "user_skills_manage" ON public.user_skills FOR ALL USING (auth.uid() = user_id OR public.is_admin());

-- User Embeddings
CREATE POLICY "user_embeddings_select" ON public.user_embeddings FOR SELECT USING (public.is_verified_member() OR auth.uid() = user_id);
CREATE POLICY "user_embeddings_manage" ON public.user_embeddings FOR ALL USING (auth.uid() = user_id OR public.is_admin());

-- Connections
CREATE POLICY "connections_select" ON public.connections FOR SELECT USING (
  auth.uid() = requester_id OR auth.uid() = addressee_id OR public.is_admin()
);
CREATE POLICY "connections_insert" ON public.connections FOR INSERT WITH CHECK (
  public.is_verified_member() AND auth.uid() = requester_id
);
CREATE POLICY "connections_update" ON public.connections FOR UPDATE USING (
  auth.uid() = requester_id OR auth.uid() = addressee_id OR public.is_admin()
);
CREATE POLICY "connections_delete" ON public.connections FOR DELETE USING (
  auth.uid() = requester_id OR auth.uid() = addressee_id OR public.is_admin()
);

-- Projects
CREATE POLICY "projects_select" ON public.projects FOR SELECT USING (public.is_verified_member() OR public.is_admin());
CREATE POLICY "projects_insert" ON public.projects FOR INSERT WITH CHECK (
  public.is_verified_member() AND auth.uid() = owner_id
);
CREATE POLICY "projects_update" ON public.projects FOR UPDATE USING (
  auth.uid() = owner_id OR auth.uid() = mentor_id OR public.is_admin()
);
CREATE POLICY "projects_delete" ON public.projects FOR DELETE USING (
  auth.uid() = owner_id OR public.is_admin()
);

-- Project Members
CREATE POLICY "project_members_select" ON public.project_members FOR SELECT USING (
  public.is_verified_member() OR public.is_admin()
);
CREATE POLICY "project_members_manage" ON public.project_members FOR ALL USING (
  public.is_project_owner_or_mentor(project_id) OR auth.uid() = user_id OR public.is_admin()
);

-- Project Applications
CREATE POLICY "project_applications_select" ON public.project_applications FOR SELECT USING (
  auth.uid() = applicant_id
  OR public.is_project_owner_or_mentor(project_id)
  OR public.is_admin()
);
CREATE POLICY "project_applications_insert" ON public.project_applications FOR INSERT WITH CHECK (
  public.is_verified_member() AND auth.uid() = applicant_id
);
CREATE POLICY "project_applications_update" ON public.project_applications FOR UPDATE USING (
  auth.uid() = applicant_id OR public.is_project_owner_or_mentor(project_id) OR public.is_admin()
);

-- Workspace Tasks, Milestones, Resources (strictly team members only)
CREATE POLICY "tasks_team_access" ON public.tasks FOR ALL USING (
  public.is_project_member(project_id) OR public.is_admin()
);

CREATE POLICY "milestones_team_access" ON public.milestones FOR ALL USING (
  public.is_project_member(project_id) OR public.is_admin()
);

CREATE POLICY "project_resources_team_access" ON public.project_resources FOR ALL USING (
  public.is_project_member(project_id) OR public.is_admin()
);

-- Mentorship Requests
CREATE POLICY "mentorship_select" ON public.mentorship_requests FOR SELECT USING (
  auth.uid() = student_id OR auth.uid() = faculty_id OR public.is_admin()
);
CREATE POLICY "mentorship_insert" ON public.mentorship_requests FOR INSERT WITH CHECK (
  public.is_verified_member() AND auth.uid() = student_id
);
CREATE POLICY "mentorship_update" ON public.mentorship_requests FOR UPDATE USING (
  auth.uid() = student_id OR auth.uid() = faculty_id OR public.is_admin()
);

-- Conversations & Messages
CREATE POLICY "conversations_select" ON public.conversations FOR SELECT USING (
  public.is_conversation_member(id) OR public.is_admin()
);
CREATE POLICY "conversations_insert" ON public.conversations FOR INSERT WITH CHECK (
  public.is_verified_member()
);

CREATE POLICY "conversation_members_select" ON public.conversation_members FOR SELECT USING (
  public.is_conversation_member(conversation_id) OR public.is_admin()
);
CREATE POLICY "conversation_members_insert" ON public.conversation_members FOR INSERT WITH CHECK (
  public.is_verified_member()
);
CREATE POLICY "conversation_members_update" ON public.conversation_members FOR UPDATE USING (
  auth.uid() = user_id
);

CREATE POLICY "messages_select" ON public.messages FOR SELECT USING (
  public.is_conversation_member(conversation_id) OR public.is_admin()
);
CREATE POLICY "messages_insert" ON public.messages FOR INSERT WITH CHECK (
  public.is_verified_member()
  AND auth.uid() = sender_id
  AND public.is_conversation_member(conversation_id)
);
CREATE POLICY "messages_update" ON public.messages FOR UPDATE USING (
  auth.uid() = sender_id OR public.is_admin()
);

-- Discussions & Comments
CREATE POLICY "discussions_select" ON public.discussions FOR SELECT USING (public.is_verified_member() OR public.is_admin());
CREATE POLICY "discussions_insert" ON public.discussions FOR INSERT WITH CHECK (public.is_verified_member() AND auth.uid() = author_id);
CREATE POLICY "discussions_update" ON public.discussions FOR UPDATE USING (auth.uid() = author_id OR public.is_admin());
CREATE POLICY "discussions_delete" ON public.discussions FOR DELETE USING (auth.uid() = author_id OR public.is_admin());

CREATE POLICY "discussion_upvotes_select" ON public.discussion_upvotes FOR SELECT USING (public.is_verified_member());
CREATE POLICY "discussion_upvotes_manage" ON public.discussion_upvotes FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "comments_select" ON public.comments FOR SELECT USING (public.is_verified_member() OR public.is_admin());
CREATE POLICY "comments_insert" ON public.comments FOR INSERT WITH CHECK (public.is_verified_member() AND auth.uid() = author_id);
CREATE POLICY "comments_update" ON public.comments FOR UPDATE USING (auth.uid() = author_id OR public.is_admin());
CREATE POLICY "comments_delete" ON public.comments FOR DELETE USING (auth.uid() = author_id OR public.is_admin());

-- Bookmarks
CREATE POLICY "bookmarks_own" ON public.bookmarks FOR ALL USING (auth.uid() = user_id);

-- Notifications
CREATE POLICY "notifications_select_own" ON public.notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "notifications_update_own" ON public.notifications FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "notifications_insert_verified" ON public.notifications FOR INSERT WITH CHECK (public.is_verified_member() OR public.is_admin());

-- Reports
CREATE POLICY "reports_select" ON public.reports FOR SELECT USING (auth.uid() = reporter_id OR public.is_admin());
CREATE POLICY "reports_insert" ON public.reports FOR INSERT WITH CHECK (public.is_verified_member() AND auth.uid() = reporter_id);
CREATE POLICY "reports_update_admin" ON public.reports FOR UPDATE USING (public.is_admin());

-- Audit Logs (Admin only)
CREATE POLICY "audit_logs_admin_select" ON public.audit_logs FOR SELECT USING (public.is_admin());
CREATE POLICY "audit_logs_admin_insert" ON public.audit_logs FOR INSERT WITH CHECK (public.is_admin());
