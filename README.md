# Amrita Research Connect

**Connect. Collaborate. Innovate.**

A full-stack academic research networking, AI collaborator matchmaking, faculty mentorship, and project collaboration platform designed for students and faculty of Amrita Vishwa Vidyapeetham.

> **Disclaimer:** Independent academic collaboration platform built for Amrita students and faculty; not an official university portal. AI collaborator match scores are heuristic recommendations and not a scientifically validated measure of research compatibility.

## Technology Stack

- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS, Lucide Icons
- **Backend:** Next.js Route Handlers & Server Components
- **Database & Auth:** Supabase PostgreSQL (`pgvector`), Supabase Auth, Row Level Security (RLS)
- **Realtime & Storage:** Supabase Realtime (`messages`, `notifications`), Supabase Storage (`avatars`, `workspace-files`, `chat-attachments`)
- **AI Matchmaking:** OpenAI `text-embedding-3-small` + `pgvector` cosine similarity, with automatic semantic-cluster keyword fallback when `OPENAI_API_KEY` is not configured
- **Deployment:** Vercel (serverless-compatible)

## Project Structure

- `supabase/migrations/0001_initial_schema.sql` — Normalized 27-table PostgreSQL schema with `pgvector` and indexes
- `supabase/migrations/0002_rls_policies.sql` — Row Level Security policies across all tables
- `supabase/migrations/0003_functions_and_triggers.sql` — Triggers, privilege-escalation protection, `match_researchers` RPC, Realtime publication, and Storage buckets
- `supabase/seed.sql` — Approved email domains, campuses, departments, research interests, and skills
- `supabase/demo_data.sql` — Optional fictional demonstration users, projects, and forum threads
- `src/app/` — All 19+ Next.js App Router pages (`/`, `/login`, `/register`, `/onboarding`, `/dashboard`, `/discover`, `/matches`, `/profile/[id]`, `/projects`, `/projects/create`, `/projects/[id]`, `/workspace/[id]`, `/connections`, `/messages`, `/mentors`, `/forum`, `/notifications`, `/settings`, `/admin`)

## Local Development Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your Supabase project credentials:
   ```bash
   cp .env.example .env.local
   ```
   Required variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only, used for account deletion)
   - `OPENAI_API_KEY` (optional; falls back to keyword/concept matching if omitted)

3. **Initialize Supabase Database:**
   Run the SQL files in your Supabase SQL Editor in order:
   1. `supabase/migrations/0001_initial_schema.sql`
   2. `supabase/migrations/0002_rls_policies.sql`
   3. `supabase/migrations/0003_functions_and_triggers.sql`
   4. `supabase/seed.sql`
   5. *(Optional)* `supabase/demo_data.sql`

4. **Configure Supabase Auth Redirect URLs:**
   In Supabase Dashboard → **Authentication → URL Configuration**:
   - **Site URL:** `http://localhost:3000` (or your Vercel production URL)
   - **Redirect URLs:**
     - `http://localhost:3000/auth/callback`
     - `https://your-production-domain.vercel.app/auth/callback`

5. **Run the development server:**
   ```bash
   npm run dev
   ```

## Testing & Verification

```bash
npm run test       # Run Vitest unit tests
npm run lint       # Run ESLint
npx tsc --noEmit   # Run TypeScript type check
npm run build      # Build production Next.js bundle
```

## GitHub & Vercel Deployment

1. Push this repository to GitHub:
   ```bash
   git add .
   git commit -m "Initial Amrita Research Connect release"
   git branch -M main
   git remote add origin https://github.com/<your-org>/amrita-research-connect.git
   git push -u origin main
   ```
2. Import the repository in **Vercel** (https://vercel.com/new).
3. Add environment variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and optionally `OPENAI_API_KEY` and `NEXT_PUBLIC_APP_URL`) for Production & Preview environments.
4. Deploy. Update Supabase **Authentication → URL Configuration** with your live `https://<your-app>.vercel.app/auth/callback` URL and optional custom domain (HTTPS is provisioned automatically by Vercel).
