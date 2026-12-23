-- Amrita Research Connect: Seed & Fictional Demonstration Data
-- Note: Demonstration profiles/projects reference synthetic auth.users UUIDs for local/demo seeding.
-- In production, real users register via Supabase Auth.

-- 1. Configurable Approved University Email Domains
INSERT INTO public.allowed_email_domains (domain, description, is_active) VALUES
  ('amrita.edu', 'Amrita Vishwa Vidyapeetham Faculty & Staff Domain', TRUE),
  ('cb.students.amrita.edu', 'Coimbatore Campus Student Domain', TRUE),
  ('am.students.amrita.edu', 'Amritapuri Campus Student Domain', TRUE),
  ('bl.students.amrita.edu', 'Bengaluru Campus Student Domain', TRUE),
  ('ch.students.amrita.edu', 'Chennai Campus Student Domain', TRUE),
  ('cb.amrita.edu', 'Coimbatore Campus Domain', TRUE),
  ('am.amrita.edu', 'Amritapuri Campus Domain', TRUE),
  ('bl.amrita.edu', 'Bengaluru Campus Domain', TRUE),
  ('ch.amrita.edu', 'Chennai Campus Domain', TRUE)
ON CONFLICT (domain) DO NOTHING;

-- 2. Campuses
INSERT INTO public.campuses (id, name, code, city, state) VALUES
  ('11111111-1111-1111-1111-111111111101', 'Coimbatore', 'CB', 'Coimbatore', 'Tamil Nadu'),
  ('11111111-1111-1111-1111-111111111102', 'Amritapuri', 'AM', 'Kollam', 'Kerala'),
  ('11111111-1111-1111-1111-111111111103', 'Bengaluru', 'BL', 'Bengaluru', 'Karnataka'),
  ('11111111-1111-1111-1111-111111111104', 'Chennai', 'CH', 'Chennai', 'Tamil Nadu'),
  ('11111111-1111-1111-1111-111111111105', 'Amaravati', 'AV', 'Amaravati', 'Andhra Pradesh'),
  ('11111111-1111-1111-1111-111111111106', 'Kochi', 'KC', 'Kochi', 'Kerala')
ON CONFLICT (code) DO NOTHING;

-- 3. Departments
INSERT INTO public.departments (id, name, code, description) VALUES
  ('22222222-2222-2222-2222-222222222201', 'Computer Science & Engineering', 'CSE', 'Algorithms, AI, Systems, and Software Engineering'),
  ('22222222-2222-2222-2222-222222222202', 'Artificial Intelligence & Data Science', 'AIDS', 'Machine Learning, NLP, Computer Vision, and Data Science'),
  ('22222222-2222-2222-2222-222222222203', 'Electronics & Communication Engineering', 'ECE', 'VLSI, Embedded Systems, Signal Processing, and IoT'),
  ('22222222-2222-2222-2222-222222222204', 'Cybersecurity & Networks', 'CYS', 'Network Security, Cryptography, and Digital Forensics'),
  ('22222222-2222-2222-2222-222222222205', 'Biotechnology & Computational Biology', 'BIO', 'Bioinformatics, Genomics, and Biomedical Engineering'),
  ('22222222-2222-2222-2222-222222222206', 'Mechanical & Robotics Engineering', 'MEE', 'Autonomous Robotics, Mechatronics, and Computational Mechanics'),
  ('22222222-2222-2222-2222-222222222207', 'Mathematics & Computational Sciences', 'MAT', 'Applied Mathematics, Optimization, and Statistical Modeling')
ON CONFLICT (code) DO NOTHING;

-- 4. Research Interests
INSERT INTO public.research_interests (id, name, domain) VALUES
  ('33333333-3333-3333-3333-333333333301', 'Aspect-Based Sentiment Analysis', 'Natural Language Processing'),
  ('33333333-3333-3333-3333-333333333302', 'Natural Language Processing', 'Artificial Intelligence'),
  ('33333333-3333-3333-3333-333333333303', 'Multilingual Machine Learning', 'Natural Language Processing'),
  ('33333333-3333-3333-3333-333333333304', 'Transformer Architectures', 'Deep Learning'),
  ('33333333-3333-3333-3333-333333333305', 'Computer Vision & Medical Imaging', 'Computer Vision'),
  ('33333333-3333-3333-3333-333333333306', 'Federated Learning & Privacy', 'Cybersecurity'),
  ('33333333-3333-3333-3333-333333333307', 'Edge AI & TinyML', 'Embedded Systems'),
  ('33333333-3333-3333-3333-333333333308', 'Autonomous Robotics & SLAM', 'Robotics'),
  ('33333333-3333-3333-3333-333333333309', 'Bioinformatics & Drug Discovery', 'Computational Biology'),
  ('33333333-3333-3333-3333-333333333310', 'Graph Neural Networks', 'Deep Learning'),
  ('33333333-3333-3333-3333-333333333311', 'Quantum Computing & Cryptography', 'Cybersecurity'),
  ('33333333-3333-3333-3333-333333333312', 'Sustainable Smart Grids', 'Energy & IoT')
ON CONFLICT (name) DO NOTHING;

-- 5. Technical Skills
INSERT INTO public.skills (id, name, category) VALUES
  ('44444444-4444-4444-4444-444444444401', 'Python', 'Programming'),
  ('44444444-4444-4444-4444-444444444402', 'PyTorch', 'AI / ML'),
  ('44444444-4444-4444-4444-444444444403', 'Hugging Face Transformers', 'AI / ML'),
  ('44444444-4444-4444-4444-444444444404', 'Data Annotation & Corpus Design', 'NLP'),
  ('44444444-4444-4444-4444-444444444405', 'TypeScript & Next.js', 'Software Engineering'),
  ('44444444-4444-4444-4444-444444444406', 'PostgreSQL & pgvector', 'Databases'),
  ('44444444-4444-4444-4444-444444444407', 'ROS2 & Gazebo', 'Robotics'),
  ('44444444-4444-4444-4444-444444444408', 'C++ & Embedded C', 'Systems'),
  ('44444444-4444-4444-4444-444444444409', 'TensorFlow Lite', 'Edge AI'),
  ('44444444-4444-4444-4444-444444444410', 'R & Bioconductor', 'Bioinformatics'),
  ('44444444-4444-4444-4444-444444444411', 'Docker & Kubernetes', 'Infrastructure'),
  ('44444444-4444-4444-4444-444444444412', 'LaTeX & Academic Writing', 'Research')
ON CONFLICT (name) DO NOTHING;
