import Link from 'next/link';
import {
  BookOpenCheck,
  Sparkles,
  Users,
  FolderKanban,
  GraduationCap,
  MessageSquare,
  ShieldCheck,
  ArrowRight,
  Cpu,
  Dna,
  Bot,
  Lock,
  Globe,
  Zap,
} from 'lucide-react';

const FEATURES = [
  {
    icon: Sparkles,
    title: 'AI Collaborator Matchmaking',
    description:
      'Discover peers across campuses using semantic embeddings and complementary skill analysis—even when researchers use different terminology.',
  },
  {
    icon: FolderKanban,
    title: 'Research Project Hub & Workspace',
    description:
      'Publish research opportunities, recruit interdisciplinary teams, and manage tasks, milestones, notes, and datasets in a private workspace.',
  },
  {
    icon: GraduationCap,
    title: 'Faculty Mentorship',
    description:
      'Connect with verified Amrita faculty members, explore open mentorship topics, and collaborate under structured academic guidance.',
  },
  {
    icon: MessageSquare,
    title: 'Real-Time Messaging & Forum',
    description:
      'Coordinate seamlessly with 1-to-1 chats, project group channels, and domain-tagged academic discussions.',
  },
  {
    icon: Users,
    title: 'Cross-Campus Networking',
    description:
      'Bridge Coimbatore, Amritapuri, Bengaluru, Chennai, Amaravati, and Kochi campuses in a unified research directory.',
  },
  {
    icon: ShieldCheck,
    title: 'Verified Academic Community',
    description:
      'Protected by university email domain verification, role-based access control, and Supabase Row Level Security.',
  },
];

const DOMAINS = [
  {
    icon: Globe,
    name: 'Natural Language Processing',
    topics: 'Aspect-Based Sentiment Analysis, Multilingual ML, Transformers',
  },
  {
    icon: Cpu,
    name: 'Edge AI & Embedded Systems',
    topics: 'TinyML, Hardware Acceleration, IoT Sensor Networks',
  },
  {
    icon: Lock,
    name: 'Cybersecurity & Privacy',
    topics: 'Federated Learning, Cryptography, Network Forensics',
  },
  {
    icon: Dna,
    name: 'Computational Biology',
    topics: 'Genomics, Bioinformatics, Drug Discovery',
  },
  {
    icon: Bot,
    name: 'Autonomous Robotics',
    topics: 'SLAM, Mechatronics, Swarm Intelligence',
  },
  {
    icon: Zap,
    name: 'Sustainable Energy & Grids',
    topics: 'Smart Microgrids, Renewable Forecasting, Power Systems',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-border bg-card/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-maroon text-white shadow-sm">
              <BookOpenCheck className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-foreground">
                Amrita Research Connect
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-muted-foreground">
            <a href="#features" className="hover:text-maroon transition-colors">
              Features
            </a>
            <a href="#domains" className="hover:text-maroon transition-colors">
              Research Domains
            </a>
            <a href="#campuses" className="hover:text-maroon transition-colors">
              Campuses
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-xl px-4 py-2 text-sm font-medium text-foreground hover:bg-muted transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 rounded-xl bg-maroon px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-maroon-hover transition-colors"
            >
              Get Started <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-border bg-card">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-maroon-border bg-maroon-soft px-3.5 py-1 text-xs font-semibold text-maroon mb-6">
              Exclusively for Students &amp; Faculty of Amrita Vishwa Vidyapeetham
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Connect. Collaborate.{' '}
              <span className="text-maroon">Innovate.</span>
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
              Amrita Research Connect is a centralized academic research
              networking and project collaboration platform. Discover peers with
              complementary technical skills across departments and campuses,
              connect with faculty mentors, and build impactful research teams.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-maroon px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-maroon-hover transition-colors"
              >
                Get Started with University Email
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-6 py-3 text-sm font-semibold text-foreground hover:bg-muted transition-colors"
              >
                Sign In to Workspace
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 bg-background">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Built for Interdisciplinary Academic Research
            </h2>
            <p className="mt-2 text-muted-foreground">
              Everything student researchers and faculty mentors need to go from
              an initial research question to a collaborative publication.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl border border-border bg-card p-6 shadow-sm hover:border-maroon/40 transition-colors"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-maroon-soft text-maroon mb-4">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold text-foreground">
                    {f.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {f.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Research Domains */}
      <section id="domains" className="py-20 border-t border-border bg-card">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Featured Research Domains
            </h2>
            <p className="mt-2 text-muted-foreground">
              Explore active research themes across engineering, sciences, and
              computational disciplines.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {DOMAINS.map((d) => {
              const Icon = d.icon;
              return (
                <div
                  key={d.name}
                  className="flex items-start gap-4 rounded-2xl border border-border bg-background p-5"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-maroon text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      {d.name}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {d.topics}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Campuses */}
      <section id="campuses" className="py-16 border-t border-border bg-background">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-xl font-bold tracking-tight">
            Connecting Researchers Across Campuses
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Supporting multi-campus collaboration with a configurable campus
            directory.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {[
              'Coimbatore',
              'Amritapuri',
              'Bengaluru',
              'Chennai',
              'Amaravati',
              'Kochi',
            ].map((campus) => (
              <span
                key={campus}
                className="rounded-full border border-border bg-card px-4 py-1.5 text-sm font-medium text-foreground shadow-sm"
              >
                {campus}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-border bg-card py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-3">
            <div>
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-maroon text-white">
                  <BookOpenCheck className="h-4 w-4" />
                </div>
                <span className="font-bold text-foreground">
                  Amrita Research Connect
                </span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                Connect. Collaborate. Innovate. An academic collaboration
                platform designed for students and faculty of Amrita Vishwa
                Vidyapeetham. Independent student-built initiative; not an
                official university portal.
              </p>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-foreground">
                Contact Information
              </h4>
              <ul className="mt-3 space-y-1.5 text-xs text-muted-foreground">
                <li>Support: research-connect@amrita.edu</li>
                <li>Campuses: Coimbatore · Amritapuri · Bengaluru · Chennai</li>
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-foreground">
                Governance &amp; Policies
              </h4>
              <ul className="mt-3 space-y-1.5 text-xs text-muted-foreground">
                <li>
                  <span className="font-medium text-foreground">
                    Privacy Policy:
                  </span>{' '}
                  Research profiles and project workspaces are accessible only to
                  verified university members under strict Row Level Security.
                </li>
                <li>
                  <span className="font-medium text-foreground">
                    Terms of Use:
                  </span>{' '}
                  Intended strictly for academic research, mentorship, and
                  scholarly collaboration.
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-8 border-t border-border pt-6 text-center text-xs text-muted-foreground">
            &copy; 2026 Amrita Research Connect. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
