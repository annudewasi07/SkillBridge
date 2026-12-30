-- ==========================================
-- SKILLBRIDGE SUPABASE DATABASE SCHEMA & RLS
-- ==========================================

-- 1. Create PROFILES Table
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    profile_photo TEXT DEFAULT 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    target_role TEXT DEFAULT 'Full Stack Developer',
    skill_level TEXT DEFAULT 'INTERMEDIATE',
    study_hours NUMERIC DEFAULT 120,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Create USER_PROGRESS Table for Home Hub metrics
CREATE TABLE IF NOT EXISTS public.user_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    streak_days INT DEFAULT 14,
    roadmap_progress INT DEFAULT 45,
    current_module TEXT DEFAULT 'DSA Fundamentals',
    current_module_progress INT DEFAULT 65,
    overall_progress INT DEFAULT 58,
    xp INT DEFAULT 1250,
    level INT DEFAULT 4,
    latest_badge TEXT DEFAULT 'Algorithm Apprentice',
    achievements JSONB DEFAULT '[
        {"id": "ach-1", "title": "7-Day Streak Master", "icon": "Flame", "unlockedAt": "2026-09-10"},
        {"id": "ach-2", "title": "DSA Pioneer", "icon": "Award", "unlockedAt": "2026-09-15"},
        {"id": "ach-3", "title": "ATS Resume 85+", "icon": "FileText", "unlockedAt": "2026-09-18"}
    ]'::jsonb,
    todays_tasks JSONB DEFAULT '[
        {"id": "task-1", "title": "Complete 3 LeetCode Medium Array Questions", "duration": "45 mins", "completed": false, "category": "DSA"},
        {"id": "task-2", "title": "Review React Custom Hooks & Performance Module", "duration": "30 mins", "completed": true, "category": "Frontend"},
        {"id": "task-3", "title": "Practice 1 AI Mock Technical Interview", "duration": "20 mins", "completed": false, "category": "Interview"}
    ]'::jsonb,
    completed_modules JSONB DEFAULT '["html-css", "js-es6"]'::jsonb,
    active_roadmap JSONB DEFAULT NULL,
    practice_history JSONB DEFAULT '[]'::jsonb,
    completed_projects JSONB DEFAULT '[]'::jsonb,
    ai_chat_history JSONB DEFAULT '[]'::jsonb,
    resume_data JSONB DEFAULT NULL,
    communication_history JSONB DEFAULT '[]'::jsonb,
    posted_jobs JSONB DEFAULT '[]'::jsonb,
    shortlisted_candidate_ids JSONB DEFAULT '[]'::jsonb,
    ai_recommendation JSONB DEFAULT '{
        "title": "Focus on Graph Traversal & React State Optimization",
        "reason": "Based on your Full Stack Developer roadmap target (45% complete) and pending skills in PostgreSQL & System Design.",
        "actionText": "Start Graph Algorithms Module",
        "actionView": "learn"
    }'::jsonb,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Enable Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_progress ENABLE ROW LEVEL SECURITY;

-- 4. RLS Policies for PROFILES
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
CREATE POLICY "Users can view their own profile"
    ON public.profiles FOR SELECT
    USING (auth.uid() = user_id OR auth.uid() = id);

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile"
    ON public.profiles FOR UPDATE
    USING (auth.uid() = user_id OR auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
CREATE POLICY "Users can insert their own profile"
    ON public.profiles FOR INSERT
    WITH CHECK (auth.uid() = user_id OR auth.uid() = id);

-- 5. RLS Policies for USER_PROGRESS
DROP POLICY IF EXISTS "Users can view their own progress" ON public.user_progress;
CREATE POLICY "Users can view their own progress"
    ON public.user_progress FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own progress" ON public.user_progress;
CREATE POLICY "Users can update their own progress"
    ON public.user_progress FOR UPDATE
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own progress" ON public.user_progress;
CREATE POLICY "Users can insert their own progress"
    ON public.user_progress FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- 6. Enable Realtime on USER_PROGRESS table
ALTER PUBLICATION supabase_realtime ADD TABLE public.user_progress;

-- 7. Trigger to automatically create profile & user_progress on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    user_name TEXT;
    target_role TEXT;
BEGIN
    user_name := COALESCE(NEW.raw_user_meta_data->>'full_name', SPLIT_PART(NEW.email, '@', 1));
    target_role := COALESCE(NEW.raw_user_meta_data->>'target_role', 'Full Stack Developer');

    INSERT INTO public.profiles (id, user_id, full_name, email, target_role, skill_level, study_hours)
    VALUES (
        NEW.id,
        NEW.id,
        user_name,
        NEW.email,
        target_role,
        'INTERMEDIATE',
        120
    )
    ON CONFLICT (user_id) DO NOTHING;

    INSERT INTO public.user_progress (user_id)
    VALUES (NEW.id)
    ON CONFLICT (user_id) DO NOTHING;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ==========================================
-- 8. CHANGE #21 & AI SKILL GAP ENGINE TABLES
-- ==========================================

-- CODING TOPICS
CREATE TABLE IF NOT EXISTS public.coding_topics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    topic TEXT NOT NULL,
    category TEXT DEFAULT 'General CS',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- CODING CHALLENGES
CREATE TABLE IF NOT EXISTS public.coding_challenges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    topic TEXT NOT NULL,
    language TEXT NOT NULL,
    difficulty TEXT NOT NULL,
    question JSONB NOT NULL,
    solution TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- CODING ATTEMPTS
CREATE TABLE IF NOT EXISTS public.coding_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    challenge_id UUID REFERENCES public.coding_challenges(id) ON DELETE SET NULL,
    submitted_code TEXT NOT NULL,
    runtime NUMERIC DEFAULT 0,
    score INT DEFAULT 0,
    test_cases_passed INT DEFAULT 0,
    complexity_analysis JSONB DEFAULT '{}'::jsonb,
    weak_concepts JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- MCQ ASSESSMENTS
CREATE TABLE IF NOT EXISTS public.mcq_assessments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    topic TEXT NOT NULL,
    language TEXT NOT NULL,
    difficulty TEXT NOT NULL,
    total_questions INT DEFAULT 10,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- MCQ QUESTIONS
CREATE TABLE IF NOT EXISTS public.mcq_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assessment_id UUID REFERENCES public.mcq_assessments(id) ON DELETE CASCADE,
    question TEXT NOT NULL,
    options JSONB NOT NULL,
    answer INT NOT NULL,
    explanation TEXT NOT NULL,
    code_snippet TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- MCQ ATTEMPTS
CREATE TABLE IF NOT EXISTS public.mcq_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    assessment_id UUID REFERENCES public.mcq_assessments(id) ON DELETE SET NULL,
    selected_answers JSONB NOT NULL,
    score INT NOT NULL,
    accuracy_by_difficulty JSONB DEFAULT '{}'::jsonb,
    topic_performance JSONB DEFAULT '{}'::jsonb,
    weak_topics JSONB DEFAULT '[]'::jsonb,
    ai_error_explanations JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- SKILL GAP PROFILES
CREATE TABLE IF NOT EXISTS public.skill_gap_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    extracted_skills JSONB DEFAULT '[]'::jsonb,
    target_goal JSONB DEFAULT '{}'::jsonb,
    company_weights JSONB DEFAULT '{}'::jsonb,
    evidence_scores JSONB DEFAULT '{}'::jsonb,
    readiness_prediction JSONB DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on new tables
ALTER TABLE public.coding_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coding_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coding_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mcq_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mcq_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mcq_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_gap_profiles ENABLE ROW LEVEL SECURITY;

-- Public read access for topics & challenges
CREATE POLICY "Anyone can read topics" ON public.coding_topics FOR SELECT USING (true);
CREATE POLICY "Anyone can read challenges" ON public.coding_challenges FOR SELECT USING (true);
CREATE POLICY "Anyone can read mcq_assessments" ON public.mcq_assessments FOR SELECT USING (true);
CREATE POLICY "Anyone can read mcq_questions" ON public.mcq_questions FOR SELECT USING (true);

-- User RLS policies
CREATE POLICY "Users view own coding_attempts" ON public.coding_attempts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own coding_attempts" ON public.coding_attempts FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users view own mcq_attempts" ON public.mcq_attempts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own mcq_attempts" ON public.mcq_attempts FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users view own skill_gap_profile" ON public.skill_gap_profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own skill_gap_profile" ON public.skill_gap_profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own skill_gap_profile" ON public.skill_gap_profiles FOR UPDATE USING (auth.uid() = user_id);

-- USER PROJECTS TABLE
CREATE TABLE IF NOT EXISTS public.user_projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    project_id TEXT NOT NULL,
    title TEXT NOT NULL,
    level TEXT NOT NULL,
    description TEXT NOT NULL,
    skills JSONB DEFAULT '[]'::jsonb,
    tech_stack JSONB DEFAULT '[]'::jsonb,
    github_tree TEXT NOT NULL,
    milestones JSONB DEFAULT '[]'::jsonb,
    completed BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.user_projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view user_projects" ON public.user_projects FOR SELECT USING (true);
CREATE POLICY "Users insert own user_projects" ON public.user_projects FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);
CREATE POLICY "Users update own user_projects" ON public.user_projects FOR UPDATE USING (auth.uid() = user_id OR user_id IS NULL);

-- PRACTICE LAB CODING SESSIONS TABLE
CREATE TABLE IF NOT EXISTS public.coding_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    language TEXT NOT NULL,
    topic TEXT NOT NULL,
    difficulty TEXT NOT NULL,
    number_of_questions INT DEFAULT 5,
    status TEXT DEFAULT 'ACTIVE',
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

ALTER TABLE public.coding_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view coding_sessions" ON public.coding_sessions FOR SELECT USING (true);
CREATE POLICY "Users insert own coding_sessions" ON public.coding_sessions FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);
CREATE POLICY "Users update own coding_sessions" ON public.coding_sessions FOR UPDATE USING (auth.uid() = user_id OR user_id IS NULL);

-- PRACTICE LAB HINT USAGE TABLE
CREATE TABLE IF NOT EXISTS public.coding_hint_usage (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    question_id TEXT NOT NULL,
    hint_number INT NOT NULL,
    used_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.coding_hint_usage ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view coding_hint_usage" ON public.coding_hint_usage FOR SELECT USING (true);
CREATE POLICY "Users insert own coding_hint_usage" ON public.coding_hint_usage FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

-- PRACTICE LAB MCQ SESSIONS TABLE
CREATE TABLE IF NOT EXISTS public.mcq_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    topic TEXT NOT NULL,
    language TEXT NOT NULL,
    difficulty TEXT NOT NULL,
    number_of_questions INT DEFAULT 10,
    timer_seconds INT DEFAULT 720,
    status TEXT DEFAULT 'ACTIVE',
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

ALTER TABLE public.mcq_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view mcq_sessions" ON public.mcq_sessions FOR SELECT USING (true);
CREATE POLICY "Users insert own mcq_sessions" ON public.mcq_sessions FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);
CREATE POLICY "Users update own mcq_sessions" ON public.mcq_sessions FOR UPDATE USING (auth.uid() = user_id OR user_id IS NULL);



