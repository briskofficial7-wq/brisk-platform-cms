-- ============================================================================
-- BRISK Platform 1.0 - Full Non-Destructive Database Schema, RLS & Storage
-- Safe to run on existing Supabase database (preserves existing data & profiles)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. EXTEND EXISTING PROFILES TABLE SAFELY
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  email TEXT,
  whatsapp TEXT,
  university TEXT,
  faculty TEXT,
  major TEXT,
  academic_level TEXT,
  residential_area TEXT,
  birth_date DATE,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'student';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS department TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS job_title TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_url TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'profiles_role_check'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_role_check
      CHECK (role IN ('student', 'trainer', 'employee', 'admin'));
  END IF;
END $$;

-- 2. CORE COURSES & TRAINER ASSIGNMENT TABLES
CREATE TABLE IF NOT EXISTS public.courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  trainer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  hours INTEGER DEFAULT 0,
  start_date DATE,
  end_date DATE,
  max_seats INTEGER,
  is_paid BOOLEAN NOT NULL DEFAULT false,
  price NUMERIC(10,2) DEFAULT 0,
  currency TEXT DEFAULT 'USD',
  payment_instructions TEXT,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Many-to-many trainer-course assignments (supports multiple trainers per course & strict RLS)
CREATE TABLE IF NOT EXISTS public.course_trainers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  trainer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  assigned_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(course_id, trainer_id)
);

-- 3. ENROLLMENTS & PAYMENT RECEIPTS
CREATE TABLE IF NOT EXISTS public.enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'completed')),
  receipt_path TEXT,
  receipt_notes TEXT,
  rejection_reason TEXT,
  progress_percent INTEGER NOT NULL DEFAULT 0 CHECK (progress_percent >= 0 AND progress_percent <= 100),
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(course_id, student_id)
);

-- 4. COURSE MATERIALS (LECTURES, PDF, PPT, WORD, VIDEOS)
CREATE TABLE IF NOT EXISTS public.course_materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  unit_title TEXT DEFAULT 'الوحدة الأولى',
  title TEXT NOT NULL,
  description TEXT,
  material_type TEXT NOT NULL DEFAULT 'lecture' CHECK (material_type IN ('lecture', 'pdf', 'ppt', 'word', 'video', 'link')),
  file_path TEXT,
  file_name TEXT,
  external_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 1,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.material_completions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  material_id UUID NOT NULL REFERENCES public.course_materials(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  completed_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(material_id, student_id)
);

-- 5. EXAMS & ATTEMPTS
CREATE TABLE IF NOT EXISTS public.exams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  duration_minutes INTEGER NOT NULL DEFAULT 30,
  total_marks NUMERIC(6,2) NOT NULL DEFAULT 100,
  due_date TIMESTAMPTZ,
  questions JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.exam_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  score NUMERIC(6,2) NOT NULL DEFAULT 0,
  max_score NUMERIC(6,2) NOT NULL DEFAULT 100,
  submitted_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(exam_id, student_id)
);

-- 6. ASSIGNMENTS & SUBMISSIONS
CREATE TABLE IF NOT EXISTS public.assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  due_date TIMESTAMPTZ,
  max_score NUMERIC(6,2) NOT NULL DEFAULT 100,
  attachment_path TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.assignment_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id UUID NOT NULL REFERENCES public.assignments(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  submission_text TEXT,
  file_path TEXT,
  file_name TEXT,
  external_link TEXT,
  score NUMERIC(6,2),
  feedback TEXT,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'graded')),
  graded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  graded_at TIMESTAMPTZ,
  submitted_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(assignment_id, student_id)
);

-- 7. ATTENDANCE & CERTIFICATES
CREATE TABLE IF NOT EXISTS public.attendance_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  session_date DATE NOT NULL,
  session_title TEXT,
  status TEXT NOT NULL DEFAULT 'present' CHECK (status IN ('present', 'absent', 'late', 'excused')),
  recorded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(course_id, student_id, session_date)
);

CREATE TABLE IF NOT EXISTS public.certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  certificate_code TEXT UNIQUE NOT NULL DEFAULT ('BRISK-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  status TEXT NOT NULL DEFAULT 'pending_admin' CHECK (status IN ('pending_admin', 'approved', 'rejected')),
  requested_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  issued_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(course_id, student_id)
);

-- 8. EMPLOYEE TASKS, SUBMISSIONS & UPDATES
CREATE TABLE IF NOT EXISTS public.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  assigned_to UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  department TEXT,
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_progress', 'pending_review', 'needs_revision', 'completed', 'overdue')),
  start_date DATE DEFAULT CURRENT_DATE,
  due_date TIMESTAMPTZ NOT NULL,
  extension_requested_date TIMESTAMPTZ,
  extension_reason TEXT,
  extension_status TEXT CHECK (extension_status IN ('pending', 'approved', 'rejected')),
  review_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.task_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  note TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.task_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  employee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  file_path TEXT,
  file_name TEXT,
  file_type TEXT,
  external_link TEXT,
  description TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT true,
  submitted_at TIMESTAMPTZ DEFAULT now()
);

-- 9. MEETINGS, REPORTS & EVALUATIONS
CREATE TABLE IF NOT EXISTS public.meetings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  topic TEXT,
  organizer TEXT DEFAULT 'إدارة شركة BRISK',
  meeting_date DATE NOT NULL,
  meeting_time TEXT NOT NULL,
  location_or_link TEXT,
  is_online BOOLEAN NOT NULL DEFAULT true,
  minutes TEXT,
  decisions TEXT,
  attachment_path TEXT,
  attachment_name TEXT,
  status TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'completed', 'cancelled')),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.meeting_attendees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id UUID NOT NULL REFERENCES public.meetings(id) ON DELETE CASCADE,
  employee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  attendance_status TEXT NOT NULL DEFAULT 'invited' CHECK (attendance_status IN ('invited', 'confirmed', 'attended', 'absent')),
  UNIQUE(meeting_id, employee_id)
);

CREATE TABLE IF NOT EXISTS public.employee_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  report_type TEXT NOT NULL DEFAULT 'weekly' CHECK (report_type IN ('weekly', 'monthly')),
  period_label TEXT NOT NULL,
  completed_tasks TEXT,
  ongoing_tasks TEXT,
  delivered_work TEXT,
  challenges TEXT,
  achievements TEXT,
  next_plan TEXT,
  management_needs TEXT,
  attachment_path TEXT,
  attachment_name TEXT,
  admin_feedback TEXT,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'reviewed')),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.employee_evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  evaluator_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  period_label TEXT NOT NULL,
  overall_score INTEGER NOT NULL CHECK (overall_score BETWEEN 0 AND 100),
  task_commitment INTEGER NOT NULL CHECK (task_commitment BETWEEN 0 AND 100),
  work_quality INTEGER NOT NULL CHECK (work_quality BETWEEN 0 AND 100),
  deadline_adherence INTEGER NOT NULL CHECK (deadline_adherence BETWEEN 0 AND 100),
  meeting_participation INTEGER NOT NULL CHECK (meeting_participation BETWEEN 0 AND 100),
  admin_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 10. ANNOUNCEMENTS, MESSAGES, NOTIFICATIONS & AUDIT LOGS
CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  target_scope TEXT NOT NULL DEFAULT 'all' CHECK (target_scope IN ('all', 'students', 'trainers', 'employees', 'course')),
  course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
  department TEXT,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  reply_text TEXT,
  replied_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  replied_at TIMESTAMPTZ,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  category TEXT DEFAULT 'general',
  link_target TEXT,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_email TEXT,
  action TEXT NOT NULL,
  target_table TEXT NOT NULL,
  target_id TEXT,
  details JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- SECURITY HELPER FUNCTIONS (SECURITY DEFINER - SERVER-SIDE ENFORCEMENT)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE((SELECT role FROM public.profiles WHERE id = auth.uid()), 'student');
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.get_my_role() = 'admin';
$$;

CREATE OR REPLACE FUNCTION public.is_course_trainer(p_course_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.course_trainers ct
    WHERE ct.course_id = p_course_id AND ct.trainer_id = auth.uid()
  ) OR EXISTS (
    SELECT 1 FROM public.courses c
    WHERE c.id = p_course_id AND c.trainer_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_enrolled_approved(p_course_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.enrollments e
    WHERE e.course_id = p_course_id
      AND e.student_id = auth.uid()
      AND e.status IN ('approved', 'completed')
  );
$$;

-- Helper to notify all admins safely
CREATE OR REPLACE FUNCTION public.notify_admins(p_title TEXT, p_body TEXT, p_category TEXT DEFAULT 'admin')
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.notifications (user_id, title, body, category)
  SELECT id, p_title, p_body, p_category FROM public.profiles WHERE role = 'admin';
END;
$$;

-- Helper to log audit events from triggers
CREATE OR REPLACE FUNCTION public.log_audit(p_action TEXT, p_table TEXT, p_target_id TEXT, p_details JSONB DEFAULT '{}'::jsonb)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email TEXT;
BEGIN
  SELECT email INTO v_email FROM public.profiles WHERE id = auth.uid();
  INSERT INTO public.audit_logs (actor_id, actor_email, action, target_table, target_id, details)
  VALUES (auth.uid(), v_email, p_action, p_table, p_target_id, p_details);
END;
$$;

-- ============================================================================
-- SECURITY TRIGGERS (PREVENT ROLE ESCALATION & AUTOMATE NOTIFICATIONS / AUDIT)
-- ============================================================================

-- Prevent non-admin users from escalating their own role in profiles
CREATE OR REPLACE FUNCTION public.protect_profile_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    IF TG_OP = 'UPDATE' AND NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Only administrators can change user roles';
    END IF;
    IF TG_OP = 'INSERT' AND NEW.role IS DISTINCT FROM 'student' THEN
      NEW.role := 'student';
    END IF;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_role ON public.profiles;
CREATE TRIGGER trg_protect_profile_role
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_role();

-- Prevent students from self-approving enrollments
CREATE OR REPLACE FUNCTION public.protect_enrollment_integrity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    IF TG_OP = 'INSERT' THEN
      NEW.status := 'pending';
      NEW.reviewed_by := NULL;
      NEW.reviewed_at := NULL;
      NEW.rejection_reason := NULL;
    ELSIF TG_OP = 'UPDATE' THEN
      -- Allow student to re-upload receipt when rejected -> resets to pending
      IF OLD.student_id = auth.uid() AND OLD.status = 'rejected' AND NEW.receipt_path IS DISTINCT FROM OLD.receipt_path THEN
        NEW.status := 'pending';
        NEW.rejection_reason := NULL;
      ELSIF OLD.student_id = auth.uid() AND OLD.status IN ('approved', 'completed') AND NEW.status = OLD.status THEN
        -- Allow progress_percent update only
        NEW.status := OLD.status;
      ELSIF public.is_course_trainer(OLD.course_id) THEN
        -- Trainers cannot approve/reject paid/free enrollments directly; only update progress
        NEW.status := OLD.status;
      ELSE
        RAISE EXCEPTION 'Unauthorized enrollment status modification';
      END IF;
    END IF;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_enrollment_integrity ON public.enrollments;
CREATE TRIGGER trg_protect_enrollment_integrity
  BEFORE INSERT OR UPDATE ON public.enrollments
  FOR EACH ROW EXECUTE FUNCTION public.protect_enrollment_integrity();

-- Auto notifications + audit on enrollment insert/status change
CREATE OR REPLACE FUNCTION public.trg_enrollment_events()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_course_title TEXT;
  v_student_name TEXT;
BEGIN
  SELECT title INTO v_course_title FROM public.courses WHERE id = NEW.course_id;
  SELECT full_name INTO v_student_name FROM public.profiles WHERE id = NEW.student_id;

  IF TG_OP = 'INSERT' THEN
    PERFORM public.notify_admins(
      'طلب تسجيل جديد في دورة',
      'تقدم الطالب ' || COALESCE(v_student_name, 'طالب') || ' للتسجيل في دورة: ' || COALESCE(v_course_title, ''),
      'enrollment'
    );
    PERFORM public.log_audit('enrollment_requested', 'enrollments', NEW.id::text, jsonb_build_object('course_id', NEW.course_id, 'student_id', NEW.student_id));
  ELSIF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status = 'approved' THEN
      INSERT INTO public.notifications (user_id, title, body, category)
      VALUES (NEW.student_id, 'تم قبول تسجيلك في الدورة', 'أهلاً بك! تم قبول طلب تسجيلك في دورة: ' || COALESCE(v_course_title, ''), 'enrollment');

      -- Notify course trainer(s)
      INSERT INTO public.notifications (user_id, title, body, category)
      SELECT DISTINCT tid, 'طالب جديد في دورتك', 'انضم الطالب ' || COALESCE(v_student_name, '') || ' إلى دورة: ' || COALESCE(v_course_title, ''), 'enrollment'
      FROM (
        SELECT trainer_id AS tid FROM public.course_trainers WHERE course_id = NEW.course_id
        UNION
        SELECT trainer_id AS tid FROM public.courses WHERE id = NEW.course_id AND trainer_id IS NOT NULL
      ) t;
    ELSIF NEW.status = 'rejected' THEN
      INSERT INTO public.notifications (user_id, title, body, category)
      VALUES (NEW.student_id, 'تم رفض طلب التسجيل', 'تم رفض طلبك في دورة: ' || COALESCE(v_course_title, '') || COALESCE(' — السبب: ' || NEW.rejection_reason, ''), 'enrollment');
    ELSIF NEW.status = 'pending' AND OLD.status = 'rejected' THEN
      PERFORM public.notify_admins(
        'إعادة رفع إيصال دفع',
        'أعاد الطالب ' || COALESCE(v_student_name, '') || ' رفع إيصال الدفع لدورة: ' || COALESCE(v_course_title, ''),
        'enrollment'
      );
    END IF;
    PERFORM public.log_audit('enrollment_status_' || NEW.status, 'enrollments', NEW.id::text, jsonb_build_object('course_id', NEW.course_id, 'reason', NEW.rejection_reason));
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enrollment_notify ON public.enrollments;
CREATE TRIGGER trg_enrollment_notify
  AFTER INSERT OR UPDATE ON public.enrollments
  FOR EACH ROW EXECUTE FUNCTION public.trg_enrollment_events();

-- Auto notifications on new task / task review
CREATE OR REPLACE FUNCTION public.trg_task_events()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.notifications (user_id, title, body, category)
    VALUES (NEW.assigned_to, 'مهمة جديدة مسندة إليك', 'تم تكليفك بمهمة: ' || NEW.title, 'task');
    PERFORM public.log_audit('task_created', 'tasks', NEW.id::text, jsonb_build_object('assigned_to', NEW.assigned_to));
  ELSIF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status = 'pending_review' THEN
      PERFORM public.notify_admins('مهمة بانتظار المراجعة', 'تم إرسال المهمة "' || NEW.title || '" للمراجعة.', 'task');
    ELSIF NEW.status = 'needs_revision' THEN
      INSERT INTO public.notifications (user_id, title, body, category)
      VALUES (NEW.assigned_to, 'مهمة تحتاج إلى تعديل', 'أعادت الإدارة المهمة "' || NEW.title || '" للتعديل. ' || COALESCE(NEW.review_notes, ''), 'task');
    ELSIF NEW.status = 'completed' THEN
      INSERT INTO public.notifications (user_id, title, body, category)
      VALUES (NEW.assigned_to, 'تم اعتماد المهمة كمكتملة', 'تمت مراجعة واعتماد المهمة "' || NEW.title || '" بنجاح.', 'task');
    END IF;
    PERFORM public.log_audit('task_status_' || NEW.status, 'tasks', NEW.id::text, jsonb_build_object('title', NEW.title));
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_task_notify ON public.tasks;
CREATE TRIGGER trg_task_notify
  AFTER INSERT OR UPDATE ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION public.trg_task_events();

-- Auto notifications on new course material or exam
CREATE OR REPLACE FUNCTION public.trg_material_notify()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_course_title TEXT;
BEGIN
  SELECT title INTO v_course_title FROM public.courses WHERE id = NEW.course_id;
  INSERT INTO public.notifications (user_id, title, body, category)
  SELECT e.student_id, 'محاضرة/مادة جديدة في دورتك', 'تمت إضافة "' || NEW.title || '" في دورة ' || COALESCE(v_course_title, ''), 'course'
  FROM public.enrollments e
  WHERE e.course_id = NEW.course_id AND e.status = 'approved';
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_course_material_notify ON public.course_materials;
CREATE TRIGGER trg_course_material_notify
  AFTER INSERT ON public.course_materials
  FOR EACH ROW EXECUTE FUNCTION public.trg_material_notify();

CREATE OR REPLACE FUNCTION public.trg_exam_notify()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_course_title TEXT;
BEGIN
  SELECT title INTO v_course_title FROM public.courses WHERE id = NEW.course_id;
  INSERT INTO public.notifications (user_id, title, body, category)
  SELECT e.student_id, 'اختبار جديد في دورتك', 'تمت إضافة اختبار "' || NEW.title || '" في دورة ' || COALESCE(v_course_title, ''), 'exam'
  FROM public.enrollments e
  WHERE e.course_id = NEW.course_id AND e.status = 'approved';
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_course_exam_notify ON public.exams;
CREATE TRIGGER trg_course_exam_notify
  AFTER INSERT ON public.exams
  FOR EACH ROW EXECUTE FUNCTION public.trg_exam_notify();

-- Notify trainer when student submits assignment
CREATE OR REPLACE FUNCTION public.trg_assignment_submission_notify()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_title TEXT;
BEGIN
  SELECT title INTO v_title FROM public.assignments WHERE id = NEW.assignment_id;
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.notifications (user_id, title, body, category)
    SELECT DISTINCT tid, 'واجب جديد للتصحيح', 'قام أحد الطلاب برفع حل للواجب: ' || COALESCE(v_title, ''), 'assignment'
    FROM (
      SELECT trainer_id AS tid FROM public.course_trainers WHERE course_id = NEW.course_id
      UNION
      SELECT trainer_id AS tid FROM public.courses WHERE id = NEW.course_id AND trainer_id IS NOT NULL
    ) t;
  ELSIF TG_OP = 'UPDATE' AND NEW.status = 'graded' AND OLD.status IS DISTINCT FROM 'graded' THEN
    INSERT INTO public.notifications (user_id, title, body, category)
    VALUES (NEW.student_id, 'تم تصحيح الواجب', 'تم رصد درجتك في الواجب "' || COALESCE(v_title, '') || '": ' || COALESCE(NEW.score::text, ''), 'assignment');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_assignment_sub_notify ON public.assignment_submissions;
CREATE TRIGGER trg_assignment_sub_notify
  AFTER INSERT OR UPDATE ON public.assignment_submissions
  FOR EACH ROW EXECUTE FUNCTION public.trg_assignment_submission_notify();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES - ENFORCED AT DATABASE LEVEL
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_trainers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.material_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignment_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meeting_attendees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- PROFILES POLICIES
DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;
CREATE POLICY "profiles_select_policy" ON public.profiles FOR SELECT USING (
  auth.uid() = id
  OR public.is_admin()
  -- Students & trainers can see trainer names of published courses
  OR role = 'trainer'
  -- Trainers can see ONLY students enrolled in THEIR assigned courses
  OR (
    public.get_my_role() = 'trainer' AND EXISTS (
      SELECT 1 FROM public.enrollments e
      WHERE e.student_id = profiles.id AND public.is_course_trainer(e.course_id)
    )
  )
);

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT WITH CHECK (
  auth.uid() = id OR public.is_admin()
);

DROP POLICY IF EXISTS "profiles_update_policy" ON public.profiles;
CREATE POLICY "profiles_update_policy" ON public.profiles FOR UPDATE USING (
  auth.uid() = id OR public.is_admin()
);

-- COURSES POLICIES
-- Admin sees all; Students see published courses; Trainers see ONLY assigned courses!
DROP POLICY IF EXISTS "courses_select_policy" ON public.courses;
CREATE POLICY "courses_select_policy" ON public.courses FOR SELECT USING (
  public.is_admin()
  OR (public.get_my_role() = 'trainer' AND public.is_course_trainer(id))
  OR (public.get_my_role() IN ('student', 'employee') AND status = 'published')
);

DROP POLICY IF EXISTS "courses_admin_insert" ON public.courses;
CREATE POLICY "courses_admin_insert" ON public.courses FOR INSERT WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "courses_admin_update" ON public.courses;
CREATE POLICY "courses_admin_update" ON public.courses FOR UPDATE USING (public.is_admin());

DROP POLICY IF EXISTS "courses_admin_delete" ON public.courses;
CREATE POLICY "courses_admin_delete" ON public.courses FOR DELETE USING (public.is_admin());

-- COURSE_TRAINERS POLICIES
DROP POLICY IF EXISTS "course_trainers_select" ON public.course_trainers;
CREATE POLICY "course_trainers_select" ON public.course_trainers FOR SELECT USING (
  public.is_admin() OR trainer_id = auth.uid() OR public.get_my_role() = 'student'
);

DROP POLICY IF EXISTS "course_trainers_admin_all" ON public.course_trainers;
CREATE POLICY "course_trainers_admin_all" ON public.course_trainers FOR ALL USING (public.is_admin());

-- ENROLLMENTS POLICIES
DROP POLICY IF EXISTS "enrollments_select" ON public.enrollments;
CREATE POLICY "enrollments_select" ON public.enrollments FOR SELECT USING (
  public.is_admin()
  OR student_id = auth.uid()
  OR public.is_course_trainer(course_id)
);

DROP POLICY IF EXISTS "enrollments_student_insert" ON public.enrollments;
CREATE POLICY "enrollments_student_insert" ON public.enrollments FOR INSERT WITH CHECK (
  student_id = auth.uid() OR public.is_admin()
);

DROP POLICY IF EXISTS "enrollments_update" ON public.enrollments;
CREATE POLICY "enrollments_update" ON public.enrollments FOR UPDATE USING (
  public.is_admin() OR student_id = auth.uid()
);

DROP POLICY IF EXISTS "enrollments_admin_delete" ON public.enrollments;
CREATE POLICY "enrollments_admin_delete" ON public.enrollments FOR DELETE USING (public.is_admin());

-- COURSE MATERIALS POLICIES (STRICT: Student must be APPROVED; Trainer must be ASSIGNED!)
DROP POLICY IF EXISTS "materials_select" ON public.course_materials;
CREATE POLICY "materials_select" ON public.course_materials FOR SELECT USING (
  public.is_admin()
  OR public.is_course_trainer(course_id)
  OR public.is_enrolled_approved(course_id)
);

DROP POLICY IF EXISTS "materials_write" ON public.course_materials;
CREATE POLICY "materials_write" ON public.course_materials FOR INSERT WITH CHECK (
  public.is_admin() OR public.is_course_trainer(course_id)
);

DROP POLICY IF EXISTS "materials_update" ON public.course_materials;
CREATE POLICY "materials_update" ON public.course_materials FOR UPDATE USING (
  public.is_admin() OR public.is_course_trainer(course_id)
);

DROP POLICY IF EXISTS "materials_delete" ON public.course_materials;
CREATE POLICY "materials_delete" ON public.course_materials FOR DELETE USING (
  public.is_admin() OR public.is_course_trainer(course_id)
);

-- MATERIAL COMPLETIONS
DROP POLICY IF EXISTS "mat_comp_select" ON public.material_completions;
CREATE POLICY "mat_comp_select" ON public.material_completions FOR SELECT USING (
  public.is_admin() OR student_id = auth.uid() OR public.is_course_trainer(course_id)
);

DROP POLICY IF EXISTS "mat_comp_insert" ON public.material_completions;
CREATE POLICY "mat_comp_insert" ON public.material_completions FOR INSERT WITH CHECK (
  student_id = auth.uid() AND public.is_enrolled_approved(course_id)
);

-- EXAMS POLICIES
DROP POLICY IF EXISTS "exams_select" ON public.exams;
CREATE POLICY "exams_select" ON public.exams FOR SELECT USING (
  public.is_admin()
  OR public.is_course_trainer(course_id)
  OR (is_published = true AND public.is_enrolled_approved(course_id))
);

DROP POLICY IF EXISTS "exams_write" ON public.exams;
CREATE POLICY "exams_write" ON public.exams FOR ALL USING (
  public.is_admin() OR public.is_course_trainer(course_id)
);

-- EXAM ATTEMPTS POLICIES
DROP POLICY IF EXISTS "exam_attempts_select" ON public.exam_attempts;
CREATE POLICY "exam_attempts_select" ON public.exam_attempts FOR SELECT USING (
  public.is_admin() OR student_id = auth.uid() OR public.is_course_trainer(course_id)
);

DROP POLICY IF EXISTS "exam_attempts_insert" ON public.exam_attempts;
CREATE POLICY "exam_attempts_insert" ON public.exam_attempts FOR INSERT WITH CHECK (
  student_id = auth.uid() AND public.is_enrolled_approved(course_id)
);

-- ASSIGNMENTS POLICIES
DROP POLICY IF EXISTS "assignments_select" ON public.assignments;
CREATE POLICY "assignments_select" ON public.assignments FOR SELECT USING (
  public.is_admin()
  OR public.is_course_trainer(course_id)
  OR public.is_enrolled_approved(course_id)
);

DROP POLICY IF EXISTS "assignments_write" ON public.assignments;
CREATE POLICY "assignments_write" ON public.assignments FOR ALL USING (
  public.is_admin() OR public.is_course_trainer(course_id)
);

-- ASSIGNMENT SUBMISSIONS POLICIES
DROP POLICY IF EXISTS "submissions_select" ON public.assignment_submissions;
CREATE POLICY "submissions_select" ON public.assignment_submissions FOR SELECT USING (
  public.is_admin() OR student_id = auth.uid() OR public.is_course_trainer(course_id)
);

DROP POLICY IF EXISTS "submissions_student_insert" ON public.assignment_submissions;
CREATE POLICY "submissions_student_insert" ON public.assignment_submissions FOR INSERT WITH CHECK (
  student_id = auth.uid() AND public.is_enrolled_approved(course_id)
);

DROP POLICY IF EXISTS "submissions_update" ON public.assignment_submissions;
CREATE POLICY "submissions_update" ON public.assignment_submissions FOR UPDATE USING (
  public.is_admin()
  OR public.is_course_trainer(course_id)
  OR (student_id = auth.uid() AND status = 'submitted')
);

-- ATTENDANCE POLICIES
DROP POLICY IF EXISTS "attendance_select" ON public.attendance_records;
CREATE POLICY "attendance_select" ON public.attendance_records FOR SELECT USING (
  public.is_admin() OR student_id = auth.uid() OR public.is_course_trainer(course_id)
);

DROP POLICY IF EXISTS "attendance_write" ON public.attendance_records;
CREATE POLICY "attendance_write" ON public.attendance_records FOR ALL USING (
  public.is_admin() OR public.is_course_trainer(course_id)
);

-- CERTIFICATES POLICIES (Trainer can request pending_admin only; Admin approves)
DROP POLICY IF EXISTS "certs_select" ON public.certificates;
CREATE POLICY "certs_select" ON public.certificates FOR SELECT USING (
  public.is_admin()
  OR (student_id = auth.uid() AND status = 'approved')
  OR public.is_course_trainer(course_id)
);

DROP POLICY IF EXISTS "certs_insert" ON public.certificates;
CREATE POLICY "certs_insert" ON public.certificates FOR INSERT WITH CHECK (
  public.is_admin()
  OR (public.is_course_trainer(course_id) AND status = 'pending_admin')
);

DROP POLICY IF EXISTS "certs_admin_update" ON public.certificates;
CREATE POLICY "certs_admin_update" ON public.certificates FOR UPDATE USING (public.is_admin());

-- EMPLOYEE TASKS POLICIES
DROP POLICY IF EXISTS "tasks_select" ON public.tasks;
CREATE POLICY "tasks_select" ON public.tasks FOR SELECT USING (
  public.is_admin() OR assigned_to = auth.uid()
);

DROP POLICY IF EXISTS "tasks_admin_insert" ON public.tasks;
CREATE POLICY "tasks_admin_insert" ON public.tasks FOR INSERT WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "tasks_update" ON public.tasks;
CREATE POLICY "tasks_update" ON public.tasks FOR UPDATE USING (
  public.is_admin() OR assigned_to = auth.uid()
);

DROP POLICY IF EXISTS "tasks_admin_delete" ON public.tasks;
CREATE POLICY "tasks_admin_delete" ON public.tasks FOR DELETE USING (public.is_admin());

-- TASK UPDATES & SUBMISSIONS
DROP POLICY IF EXISTS "task_updates_all" ON public.task_updates;
CREATE POLICY "task_updates_all" ON public.task_updates FOR ALL USING (
  public.is_admin() OR EXISTS (
    SELECT 1 FROM public.tasks t WHERE t.id = task_id AND t.assigned_to = auth.uid()
  )
);

DROP POLICY IF EXISTS "task_submissions_select" ON public.task_submissions;
CREATE POLICY "task_submissions_select" ON public.task_submissions FOR SELECT USING (
  public.is_admin() OR employee_id = auth.uid()
);

DROP POLICY IF EXISTS "task_submissions_write" ON public.task_submissions;
CREATE POLICY "task_submissions_write" ON public.task_submissions FOR ALL USING (
  public.is_admin() OR employee_id = auth.uid()
);

-- MEETINGS & ATTENDEES
DROP POLICY IF EXISTS "meetings_select" ON public.meetings;
CREATE POLICY "meetings_select" ON public.meetings FOR SELECT USING (
  public.is_admin()
  OR EXISTS (SELECT 1 FROM public.meeting_attendees ma WHERE ma.meeting_id = id AND ma.employee_id = auth.uid())
);

DROP POLICY IF EXISTS "meetings_admin_write" ON public.meetings;
CREATE POLICY "meetings_admin_write" ON public.meetings FOR ALL USING (public.is_admin());

DROP POLICY IF EXISTS "meeting_attendees_select" ON public.meeting_attendees;
CREATE POLICY "meeting_attendees_select" ON public.meeting_attendees FOR SELECT USING (
  public.is_admin() OR employee_id = auth.uid()
);

DROP POLICY IF EXISTS "meeting_attendees_update" ON public.meeting_attendees;
CREATE POLICY "meeting_attendees_update" ON public.meeting_attendees FOR UPDATE USING (
  public.is_admin() OR employee_id = auth.uid()
);

DROP POLICY IF EXISTS "meeting_attendees_admin_write" ON public.meeting_attendees;
CREATE POLICY "meeting_attendees_admin_write" ON public.meeting_attendees FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "meeting_attendees_admin_del" ON public.meeting_attendees FOR DELETE USING (public.is_admin());

-- EMPLOYEE REPORTS & EVALUATIONS
DROP POLICY IF EXISTS "emp_reports_select" ON public.employee_reports;
CREATE POLICY "emp_reports_select" ON public.employee_reports FOR SELECT USING (
  public.is_admin() OR employee_id = auth.uid()
);

DROP POLICY IF EXISTS "emp_reports_insert" ON public.employee_reports;
CREATE POLICY "emp_reports_insert" ON public.employee_reports FOR INSERT WITH CHECK (
  employee_id = auth.uid() OR public.is_admin()
);

DROP POLICY IF EXISTS "emp_reports_update" ON public.employee_reports;
CREATE POLICY "emp_reports_update" ON public.employee_reports FOR UPDATE USING (public.is_admin());

DROP POLICY IF EXISTS "emp_eval_select" ON public.employee_evaluations;
CREATE POLICY "emp_eval_select" ON public.employee_evaluations FOR SELECT USING (
  public.is_admin() OR employee_id = auth.uid()
);

DROP POLICY IF EXISTS "emp_eval_admin_write" ON public.employee_evaluations;
CREATE POLICY "emp_eval_admin_write" ON public.employee_evaluations FOR ALL USING (public.is_admin());

-- ANNOUNCEMENTS
DROP POLICY IF EXISTS "announcements_select" ON public.announcements;
CREATE POLICY "announcements_select" ON public.announcements FOR SELECT USING (
  public.is_admin()
  OR target_scope = 'all'
  OR (target_scope = 'students' AND public.get_my_role() = 'student')
  OR (target_scope = 'trainers' AND public.get_my_role() = 'trainer')
  OR (target_scope = 'employees' AND public.get_my_role() = 'employee')
  OR (target_scope = 'course' AND (public.is_course_trainer(course_id) OR public.is_enrolled_approved(course_id)))
);

DROP POLICY IF EXISTS "announcements_write" ON public.announcements;
CREATE POLICY "announcements_write" ON public.announcements FOR INSERT WITH CHECK (
  public.is_admin()
  OR (target_scope = 'course' AND public.is_course_trainer(course_id))
);

DROP POLICY IF EXISTS "announcements_delete" ON public.announcements;
CREATE POLICY "announcements_delete" ON public.announcements FOR DELETE USING (
  public.is_admin() OR created_by = auth.uid()
);

-- MESSAGES
DROP POLICY IF EXISTS "messages_select" ON public.messages;
CREATE POLICY "messages_select" ON public.messages FOR SELECT USING (
  public.is_admin()
  OR sender_id = auth.uid()
  OR recipient_id = auth.uid()
  OR (course_id IS NOT NULL AND public.is_course_trainer(course_id))
);

DROP POLICY IF EXISTS "messages_insert" ON public.messages;
CREATE POLICY "messages_insert" ON public.messages FOR INSERT WITH CHECK (sender_id = auth.uid());

DROP POLICY IF EXISTS "messages_update" ON public.messages;
CREATE POLICY "messages_update" ON public.messages FOR UPDATE USING (
  public.is_admin()
  OR recipient_id = auth.uid()
  OR (course_id IS NOT NULL AND public.is_course_trainer(course_id))
);

-- NOTIFICATIONS
DROP POLICY IF EXISTS "notifications_select" ON public.notifications;
CREATE POLICY "notifications_select" ON public.notifications FOR SELECT USING (
  user_id = auth.uid() OR public.is_admin()
);

DROP POLICY IF EXISTS "notifications_update" ON public.notifications;
CREATE POLICY "notifications_update" ON public.notifications FOR UPDATE USING (user_id = auth.uid());

DROP POLICY IF EXISTS "notifications_insert" ON public.notifications;
CREATE POLICY "notifications_insert" ON public.notifications FOR INSERT WITH CHECK (public.is_admin());

-- AUDIT LOGS (Admin read-only; inserts via triggers/authenticated helper)
DROP POLICY IF EXISTS "audit_select_admin" ON public.audit_logs;
CREATE POLICY "audit_select_admin" ON public.audit_logs FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "audit_insert_auth" ON public.audit_logs;
CREATE POLICY "audit_insert_auth" ON public.audit_logs FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- ============================================================================
-- STORAGE BUCKETS & POLICIES (PRIVATE SECURE STORAGE)
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES
  ('payment-receipts', 'payment-receipts', false, 10485760),
  ('course-materials', 'course-materials', false, 52428800),
  ('course-submissions', 'course-submissions', false, 26214400),
  ('employee-files', 'employee-files', false, 52428800),
  ('meeting-files', 'meeting-files', false, 26214400)
ON CONFLICT (id) DO NOTHING;

-- Storage Policies: payment-receipts (student owns folder {uid}/..., admin reads all)
DROP POLICY IF EXISTS "receipts_upload" ON storage.objects;
CREATE POLICY "receipts_upload" ON storage.objects FOR INSERT WITH CHECK (
  bucket_id = 'payment-receipts'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

DROP POLICY IF EXISTS "receipts_read" ON storage.objects;
CREATE POLICY "receipts_read" ON storage.objects FOR SELECT USING (
  bucket_id = 'payment-receipts'
  AND (public.is_admin() OR auth.uid()::text = (storage.foldername(name))[1])
);

-- Storage Policies: course-materials (folder is {course_id}/...)
DROP POLICY IF EXISTS "course_mat_upload" ON storage.objects;
CREATE POLICY "course_mat_upload" ON storage.objects FOR INSERT WITH CHECK (
  bucket_id = 'course-materials'
  AND (public.is_admin() OR public.is_course_trainer(((storage.foldername(name))[1])::uuid))
);

DROP POLICY IF EXISTS "course_mat_read" ON storage.objects;
CREATE POLICY "course_mat_read" ON storage.objects FOR SELECT USING (
  bucket_id = 'course-materials'
  AND (
    public.is_admin()
    OR public.is_course_trainer(((storage.foldername(name))[1])::uuid)
    OR public.is_enrolled_approved(((storage.foldername(name))[1])::uuid)
  )
);

-- Storage Policies: course-submissions (folder is {course_id}/{student_id}/...)
DROP POLICY IF EXISTS "course_sub_upload" ON storage.objects;
CREATE POLICY "course_sub_upload" ON storage.objects FOR INSERT WITH CHECK (
  bucket_id = 'course-submissions'
  AND auth.uid()::text = (storage.foldername(name))[2]
  AND public.is_enrolled_approved(((storage.foldername(name))[1])::uuid)
);

DROP POLICY IF EXISTS "course_sub_read" ON storage.objects;
CREATE POLICY "course_sub_read" ON storage.objects FOR SELECT USING (
  bucket_id = 'course-submissions'
  AND (
    public.is_admin()
    OR auth.uid()::text = (storage.foldername(name))[2]
    OR public.is_course_trainer(((storage.foldername(name))[1])::uuid)
  )
);

-- Storage Policies: employee-files (folder is {employee_id}/...)
DROP POLICY IF EXISTS "emp_files_upload" ON storage.objects;
CREATE POLICY "emp_files_upload" ON storage.objects FOR INSERT WITH CHECK (
  bucket_id = 'employee-files'
  AND (public.is_admin() OR auth.uid()::text = (storage.foldername(name))[1])
);

DROP POLICY IF EXISTS "emp_files_read" ON storage.objects;
CREATE POLICY "emp_files_read" ON storage.objects FOR SELECT USING (
  bucket_id = 'employee-files'
  AND (public.is_admin() OR auth.uid()::text = (storage.foldername(name))[1])
);

-- Storage Policies: meeting-files
DROP POLICY IF EXISTS "meeting_files_admin_upload" ON storage.objects;
CREATE POLICY "meeting_files_admin_upload" ON storage.objects FOR INSERT WITH CHECK (
  bucket_id = 'meeting-files' AND public.is_admin()
);

DROP POLICY IF EXISTS "meeting_files_read" ON storage.objects;
CREATE POLICY "meeting_files_read" ON storage.objects FOR SELECT USING (
  bucket_id = 'meeting-files' AND (public.is_admin() OR public.get_my_role() = 'employee')
);

-- ============================================================================
-- SEED INITIAL SAMPLE COURSES (JAVA & PYTHON) IF NOT PRESENT
-- ============================================================================
INSERT INTO public.courses (title, description, image_url, hours, start_date, end_date, max_seats, is_paid, price, payment_instructions, status)
SELECT
  'كورس Java التدريبي المتكامل',
  'برنامج تدريبي متخصص يغطي أساسيات لغة Java والبرمجة الكائنية التوجه OOP وبناء مشاريع برمجية واقعية مع تقييم دوري وشهادة معتمدة من BRISK.',
  './brisk-logo.png',
  35,
  CURRENT_DATE + 7,
  CURRENT_DATE + 52,
  50,
  true,
  35.00,
  'يرجى تحويل رسوم الدورة (35$) عبر PalPay أو JawwalPay على الرقم المعتمد من الإدارة، ثم تصوير إيصال الدفع وإرفاقه هنا للمراجعة والتفعيل.',
  'published'
WHERE NOT EXISTS (SELECT 1 FROM public.courses WHERE title = 'كورس Java التدريبي المتكامل');

INSERT INTO public.courses (title, description, image_url, hours, start_date, end_date, max_seats, is_paid, price, payment_instructions, status)
SELECT
  'دورة Python من الصفر حتى الاحتراف',
  'دورة عملية متكاملة لتعلم لغة بايثون، هياكل البيانات، الأتمتة، وتطوير التطبيقات البرمجية الحديثة.',
  './brisk-logo.png',
  30,
  CURRENT_DATE + 10,
  CURRENT_DATE + 55,
  40,
  false,
  0,
  NULL,
  'published'
WHERE NOT EXISTS (SELECT 1 FROM public.courses WHERE title = 'دورة Python من الصفر حتى الاحتراف');
