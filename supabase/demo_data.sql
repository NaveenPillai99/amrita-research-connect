-- Amrita Research Connect: Optional Fictional Demonstration Data
-- Run AFTER 0001_initial_schema.sql, 0002_rls_policies.sql, 0003_functions_and_triggers.sql, and seed.sql.
-- Creates fictional student & faculty accounts in auth.users and corresponding profiles/projects/discussions.
-- Password for all demo accounts (when using Supabase Auth local/dev): DemoPass123!

DO $$
DECLARE
  v_aarav UUID := 'aaaa1111-1111-1111-1111-111111111101';
  v_meera UUID := 'aaaa1111-1111-1111-1111-111111111102';
  v_rohan UUID := 'aaaa1111-1111-1111-1111-111111111103';
  v_ananya UUID := 'aaaa1111-1111-1111-1111-111111111104';
  v_dr_karthik UUID := 'bbbb2222-2222-2222-2222-222222222201';
  v_dr_lakshmi UUID := 'bbbb2222-2222-2222-2222-222222222202';
  v_proj_nlp UUID := 'cccc3333-3333-3333-3333-333333333301';
  v_proj_med UUID := 'cccc3333-3333-3333-3333-333333333302';
  v_proj_edge UUID := 'cccc3333-3333-3333-3333-333333333303';
BEGIN
  -- Insert synthetic auth.users if they do not exist
  INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_user_meta_data, created_at, updated_at)
  VALUES
    (v_aarav, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'aarav.nair@cb.students.amrita.edu', crypt('DemoPass123!', gen_salt('bf')), NOW(), '{"full_name":"Aarav Nair","role":"student"}'::jsonb, NOW(), NOW()),
    (v_meera, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'meera.krishnan@am.students.amrita.edu', crypt('DemoPass123!', gen_salt('bf')), NOW(), '{"full_name":"Meera Krishnan","role":"student"}'::jsonb, NOW(), NOW()),
    (v_rohan, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rohan.menon@bl.students.amrita.edu', crypt('DemoPass123!', gen_salt('bf')), NOW(), '{"full_name":"Rohan Menon","role":"student"}'::jsonb, NOW(), NOW()),
    (v_ananya, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ananya.iyer@ch.students.amrita.edu', crypt('DemoPass123!', gen_salt('bf')), NOW(), '{"full_name":"Ananya Iyer","role":"student"}'::jsonb, NOW(), NOW()),
    (v_dr_karthik, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'karthik.subramanian@amrita.edu', crypt('DemoPass123!', gen_salt('bf')), NOW(), '{"full_name":"Dr. Karthik Subramanian","role":"faculty"}'::jsonb, NOW(), NOW()),
    (v_dr_lakshmi, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'lakshmi.narayanan@amrita.edu', crypt('DemoPass123!', gen_salt('bf')), NOW(), '{"full_name":"Dr. Lakshmi Narayanan","role":"faculty"}'::jsonb, NOW(), NOW())
  ON CONFLICT (id) DO NOTHING;

  -- Update profiles with rich details
  UPDATE public.profiles SET
    campus_id = '11111111-1111-1111-1111-111111111101',
    department_id = '22222222-2222-2222-2222-222222222202',
    degree = 'B.Tech',
    specialization = 'Artificial Intelligence & Data Science',
    academic_year = '4th Year',
    bio = 'Final-year AI undergraduate researching Aspect-Based Sentiment Analysis for low-resource Indian languages and transformer fine-tuning.',
    research_experience = 'Undergraduate Research Assistant at Amrita NLP Lab (2025-2026).',
    publications_summary = 'Co-authored workshop paper on Dravidian code-mixed sentiment classification.',
    ongoing_projects_summary = 'Building an Indic ABSA benchmark dataset.',
    github_url = 'https://github.com/example-aarav',
    availability_status = 'available',
    onboarding_completed = TRUE,
    profile_completion = 95
  WHERE id = v_aarav;

  UPDATE public.profiles SET
    campus_id = '11111111-1111-1111-1111-111111111102',
    department_id = '22222222-2222-2222-2222-222222222201',
    degree = 'M.Tech',
    specialization = 'Natural Language Processing',
    academic_year = '2nd Year',
    bio = 'Postgraduate researcher focusing on multilingual machine learning, transformer models, and high-quality linguistic data annotation pipelines.',
    research_experience = 'Graduate NLP Fellow, Amritapuri Campus.',
    publications_summary = '2 conference papers on cross-lingual zero-shot transfer.',
    availability_status = 'available',
    onboarding_completed = TRUE,
    profile_completion = 90
  WHERE id = v_meera;

  UPDATE public.profiles SET
    campus_id = '11111111-1111-1111-1111-111111111103',
    department_id = '22222222-2222-2222-2222-222222222203',
    degree = 'B.Tech',
    specialization = 'Embedded Systems & Edge AI',
    academic_year = '3rd Year',
    bio = 'Working on quantized neural networks for microcontroller deployment, TinyML, and real-time sensor fusion for autonomous drones.',
    availability_status = 'available',
    onboarding_completed = TRUE,
    profile_completion = 85
  WHERE id = v_rohan;

  UPDATE public.profiles SET
    campus_id = '11111111-1111-1111-1111-111111111104',
    department_id = '22222222-2222-2222-2222-222222222204',
    degree = 'B.Tech',
    specialization = 'Cybersecurity & Privacy-Preserving ML',
    academic_year = '4th Year',
    bio = 'Exploring federated learning, differential privacy, and adversarial robustness in healthcare AI systems.',
    availability_status = 'available',
    onboarding_completed = TRUE,
    profile_completion = 88
  WHERE id = v_ananya;

  UPDATE public.profiles SET
    campus_id = '11111111-1111-1111-1111-111111111101',
    department_id = '22222222-2222-2222-2222-222222222202',
    degree = 'Ph.D.',
    specialization = 'Computational Linguistics & Multimodal AI',
    academic_year = 'Associate Professor',
    bio = 'Associate Professor leading the Computational Linguistics group. Advising B.Tech, M.Tech, and Ph.D. students on NLP and responsible AI.',
    is_faculty_verified = TRUE,
    availability_status = 'open_to_mentoring',
    mentorship_available = TRUE,
    mentorship_topics = 'Aspect-Based Sentiment Analysis, Low-Resource NLP, Multimodal Transformers',
    onboarding_completed = TRUE,
    profile_completion = 100
  WHERE id = v_dr_karthik;

  UPDATE public.profiles SET
    campus_id = '11111111-1111-1111-1111-111111111102',
    department_id = '22222222-2222-2222-2222-222222222205',
    degree = 'Ph.D.',
    specialization = 'Medical Imaging & Federated Learning',
    academic_year = 'Professor',
    bio = 'Professor of Biomedical AI. Supervising cross-campus teams building privacy-preserving diagnostic models.',
    is_faculty_verified = TRUE,
    availability_status = 'open_to_mentoring',
    mentorship_available = TRUE,
    mentorship_topics = 'Medical Imaging, Federated Learning, Bioinformatics',
    onboarding_completed = TRUE,
    profile_completion = 100
  WHERE id = v_dr_lakshmi;

  -- User Interests
  INSERT INTO public.user_interests (user_id, interest_id) VALUES
    (v_aarav, '33333333-3333-3333-3333-333333333301'),
    (v_aarav, '33333333-3333-3333-3333-333333333302'),
    (v_meera, '33333333-3333-3333-3333-333333333302'),
    (v_meera, '33333333-3333-3333-3333-333333333303'),
    (v_meera, '33333333-3333-3333-3333-333333333304'),
    (v_rohan, '33333333-3333-3333-3333-333333333307'),
    (v_rohan, '33333333-3333-3333-3333-333333333308'),
    (v_ananya, '33333333-3333-3333-3333-333333333306'),
    (v_ananya, '33333333-3333-3333-3333-333333333305'),
    (v_dr_karthik, '33333333-3333-3333-3333-333333333301'),
    (v_dr_karthik, '33333333-3333-3333-3333-333333333302'),
    (v_dr_karthik, '33333333-3333-3333-3333-333333333304'),
    (v_dr_lakshmi, '33333333-3333-3333-3333-333333333305'),
    (v_dr_lakshmi, '33333333-3333-3333-3333-333333333306')
  ON CONFLICT DO NOTHING;

  -- User Skills
  INSERT INTO public.user_skills (user_id, skill_id, proficiency) VALUES
    (v_aarav, '44444444-4444-4444-4444-444444444401', 'advanced'),
    (v_aarav, '44444444-4444-4444-4444-444444444402', 'advanced'),
    (v_meera, '44444444-4444-4444-4444-444444444403', 'expert'),
    (v_meera, '44444444-4444-4444-4444-444444444404', 'advanced'),
    (v_rohan, '44444444-4444-4444-4444-444444444408', 'advanced'),
    (v_rohan, '44444444-4444-4444-4444-444444444409', 'advanced'),
    (v_ananya, '44444444-4444-4444-4444-444444444401', 'advanced'),
    (v_ananya, '44444444-4444-4444-4444-444444444402', 'intermediate')
  ON CONFLICT DO NOTHING;

  -- Sample Projects
  INSERT INTO public.projects (id, owner_id, mentor_id, title, description, research_domain, problem_statement, objectives, required_skills, required_team_size, application_deadline, status, campus_id, department_id)
  VALUES
    (
      v_proj_nlp,
      v_aarav,
      v_dr_karthik,
      'Indic-ABSA: Multilingual Aspect-Based Sentiment Analysis',
      'Developing a cross-campus benchmark dataset and transformer baseline for aspect-level sentiment in Tamil, Malayalam, and Hindi.',
      'Natural Language Processing',
      'Existing ABSA benchmarks focus predominantly on English and fail on code-mixed Dravidian text.',
      '1. Curate 5,000 annotated multi-aspect reviews. 2. Benchmark mBERT, XLM-R, and IndicBERTv2. 3. Publish open-source evaluation suite.',
      ARRAY['Python', 'PyTorch', 'Hugging Face Transformers', 'Data Annotation & Corpus Design'],
      4,
      CURRENT_DATE + INTERVAL '45 days',
      'recruiting',
      '11111111-1111-1111-1111-111111111101',
      '22222222-2222-2222-2222-222222222202'
    ),
    (
      v_proj_med,
      v_ananya,
      v_dr_lakshmi,
      'Privacy-Preserving Federated Retinal Screening',
      'Training diagnostic vision models across simulated hospital nodes without centralizing patient fundus imagery.',
      'Computer Vision & Medical Imaging',
      'Multi-center clinical AI collaboration is limited by patient data privacy regulations.',
      '1. Implement FedAvg and DP-SGD pipelines. 2. Evaluate accuracy vs privacy budget tradeoffs.',
      ARRAY['Python', 'PyTorch', 'Docker & Kubernetes'],
      5,
      CURRENT_DATE + INTERVAL '30 days',
      'recruiting',
      '11111111-1111-1111-1111-111111111104',
      '22222222-2222-2222-2222-222222222204'
    ),
    (
      v_proj_edge,
      v_rohan,
      NULL,
      'TinyML Acoustic Anomaly Detection for Campus Microgrids',
      'Deploying ultra-low-power transformer/CNN models on ESP32-S3 nodes for real-time equipment fault monitoring.',
      'Edge AI & TinyML',
      'Cloud-based predictive maintenance introduces latency and bandwidth overhead in remote sensor nodes.',
      '1. Quantize models to INT8. 2. Measure inference latency and energy per prediction on hardware.',
      ARRAY['C++ & Embedded C', 'TensorFlow Lite', 'Python'],
      3,
      CURRENT_DATE + INTERVAL '20 days',
      'in_progress',
      '11111111-1111-1111-1111-111111111103',
      '22222222-2222-2222-2222-222222222203'
    )
  ON CONFLICT (id) DO NOTHING;

  -- Sample Forum Discussions
  INSERT INTO public.discussions (author_id, title, content, domain_tag, category, upvotes_count)
  VALUES
    (v_aarav, 'Best annotation guidelines for code-mixed Aspect-Based Sentiment Analysis?', 'We are designing an annotation schema for Tamil-English and Malayalam-English product reviews. How do you handle implicit aspects and neutral polarities cleanly?', 'Natural Language Processing', 'methodology', 7),
    (v_dr_karthik, 'ACL / EMNLP Student Research Workshop — Call for Papers & Mentorship', 'Students interested in submitting short papers on multilingual NLP or multimodal reasoning can reach out for early draft reviews before the deadline.', 'Natural Language Processing', 'conference', 14),
    (v_ananya, 'Handling Non-IID data distributions in Federated Learning', 'Looking for references on FedProx vs SCAFFOLD when hospital nodes have skewed label distributions.', 'Cybersecurity', 'question', 5)
  ON CONFLICT DO NOTHING;
END $$;
