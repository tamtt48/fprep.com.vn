import { getSupabaseServerClient, verifySessionToken, fetchAllRows } from '@/lib/supabase';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import AdminDashboardClient from './AdminDashboardClient';
import { Shield, Sparkles, Activity, CheckCircle2, Calendar } from 'lucide-react';
import { getExamMetadataStore } from '@/lib/examAssignmentsStore';
import { getOperatingAcademicYear } from '@/lib/schoolUtils';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get('supabase-jwt')?.value || '';
  if (!token) {
    redirect('/');
  }

  const payload = verifySessionToken(token);
  if (!payload || !payload.sub) {
    redirect('/');
  }
  if (payload.role !== 'admin') {
    redirect('/dashboard');
  }
  const currentUserId = payload.sub;
  const adminEmail = payload.email || 'Admin';

  const supabase = await getSupabaseServerClient();

  // TỐI ƯU TRUY VẤN SONG SONG BẰNG PROMISE.ALL (VƯỢT GIỚI HẠN 1000 DÒNG MẶC ĐỊNH CỦA SUPABASE, CHỐNG TIMEOUT)
  const [
    profilesData,
    auditLogsRes,
    studentElectiveLogsData,
    studyLogsData,
    studyProgressData,
    studentDetailsData,
    lessonsRes,
    classesRes,
    subjectsRes,
    teacherClassesRes,
    examsRes,
    questionsData,
    examResultsData,
    metadataStore
  ] = await Promise.all([
    fetchAllRows(
      (from, to) =>
        supabase
          .from('profiles')
          .select('id, email, role, created_at', { count: 'exact' })
          .order('created_at', { ascending: false })
          .order('id', { ascending: true })
          .range(from, to),
      1000,
      10000
    ),
    supabase.from('audit_logs').select('id, actor_id, action, target_table, target_id, new_values, created_at, actor:profiles(email)').order('created_at', { ascending: false }).limit(300),
    fetchAllRows(
      (from, to) =>
        supabase
          .from('audit_logs')
          .select('id, target_id, target_table, action, new_values, created_at', { count: 'exact' })
          .eq('target_table', 'student_details')
          .eq('action', 'UPDATE_STUDENT_PROFILE_SETTINGS')
          .order('created_at', { ascending: false })
          .order('id', { ascending: true })
          .range(from, to),
      1000,
      10000
    ),
    fetchAllRows(
      (from, to) =>
        supabase
          .from('study_logs')
          .select('id, student_id, lesson_id, duration_seconds, created_at', { count: 'exact' })
          .order('created_at', { ascending: false })
          .order('id', { ascending: true })
          .range(from, to),
      1000,
      6000
    ),
    fetchAllRows(
      (from, to) =>
        supabase
          .from('study_progress')
          .select('student_id, lesson_id, completed', { count: 'exact' })
          .order('student_id', { ascending: true })
          .order('lesson_id', { ascending: true })
          .range(from, to),
      1000,
      6000
    ),
    fetchAllRows(
      (from, to) =>
        supabase
          .from('student_details')
          .select('student_id, mshs, full_name, class_id', { count: 'exact' })
          .order('student_id', { ascending: true })
          .range(from, to),
      1000,
      10000
    ),
    supabase.from('lessons').select('id, title, chapter_id'),
    supabase.from('classes').select('id, name, group_type, academic_year').order('name', { ascending: true }),
    supabase.from('subjects').select('id, name, group_type').order('name', { ascending: true }),
    supabase.from('teacher_classes').select('id, teacher_id, class_id, subject_id'),
    supabase.from('exams').select('id, title, subject_id, exam_type, duration_minutes, created_at'),
    fetchAllRows(
      (from, to) =>
        supabase
          .from('questions')
          .select('id, exam_id, question_type, level', { count: 'exact' })
          .order('id', { ascending: true })
          .range(from, to),
      1000,
      15000
    ),
    fetchAllRows(
      (from, to) =>
        supabase
          .from('exam_results')
          .select('id, exam_id, student_id, score, created_at', { count: 'exact' })
          .order('created_at', { ascending: false })
          .order('id', { ascending: true })
          .range(from, to),
      1000,
      20000
    ),
    getExamMetadataStore()
  ]);

  const operatingAcademicYear = getOperatingAcademicYear(classesRes.data);

  // Cắt gọn new_values trong auditLogs để tránh RSC payload vượt giới hạn 4.5MB trên Vercel
  const trimAuditLog = (log: any) => {
    const nv = log?.new_values;
    const compactNv =
      nv && typeof nv === 'object'
        ? {
            ...(nv.email !== undefined ? { email: nv.email } : {}),
            ...(nv.role !== undefined ? { role: nv.role } : {}),
            ...(nv.full_name !== undefined ? { full_name: nv.full_name } : {}),
            ...(nv.fpt_name !== undefined ? { fpt_name: nv.fpt_name } : {}),
            ...(nv.mshs !== undefined ? { mshs: nv.mshs } : {}),
            ...(nv.class_id !== undefined ? { class_id: nv.class_id } : {}),
            ...(nv.background_url !== undefined ? { background_url: nv.background_url } : {}),
            ...(nv.avatar_url !== undefined ? { avatar_url: nv.avatar_url } : {}),
            ...(nv.elective_subject_ids !== undefined ? { elective_subject_ids: nv.elective_subject_ids } : {}),
            ...(nv.title !== undefined ? { title: nv.title } : {}),
          }
        : nv;
    return {
      id: log.id,
      actor_id: log.actor_id,
      action: log.action,
      target_table: log.target_table,
      target_id: log.target_id,
      created_at: log.created_at,
      ...(log.actor ? { actor: log.actor } : {}),
      new_values: compactNv,
    };
  };

  // Hợp nhất auditLogs (300 log gần nhất + các log chọn tổ hợp học sinh, không trùng id)
  const auditLogMap = new Map<string, any>();
  (auditLogsRes.data || []).forEach((log: any) => {
    if (log?.id) auditLogMap.set(log.id, trimAuditLog(log));
  });
  (studentElectiveLogsData || []).forEach((log: any) => {
    if (log?.id && !auditLogMap.has(log.id)) {
      auditLogMap.set(log.id, trimAuditLog(log));
    }
  });
  const mergedAuditLogs = Array.from(auditLogMap.values()).sort(
    (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
  );

  return (
    <div className="space-y-5 w-full animate-fade-in">
      {/* HEADER QUẢN TRỊ VIÊN */}
      <div className="relative overflow-hidden rounded-xl bg-white dark:bg-[#0B1B55]/90 border border-[#E2E8F0] dark:border-[#1B317A] shadow-[0_2px_10px_-3px_rgba(15,23,42,0.07)]">
        <div className="h-[3px] w-full bg-gradient-to-r from-[#1746D1] via-[#2563EB] to-[#06B6D4]" />
        <div className="px-5 py-4 sm:px-6 sm:py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#1746D1] to-[#2563EB] text-white shadow-[0_6px_14px_-4px_rgba(23,70,209,0.5)] flex items-center justify-center shrink-0">
              <Shield className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-[#1746D1] dark:text-cyan-400">
                Trường THPT FPT Cần Thơ
              </span>
              <h1 className="text-lg sm:text-xl font-extrabold font-heading text-[#0B1B55] dark:text-white tracking-tight m-0">
                Bảng Điều Khiển Quản Trị
              </h1>
              <p className="text-xs sm:text-[13px] text-[#475569] dark:text-slate-300 m-0 mt-0.5">
                Giám sát vận hành, phân quyền tài khoản, quản lý lớp học và dữ liệu khảo thí toàn trường.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 self-start lg:self-center">
            <div className="px-3 py-1.5 rounded-lg bg-[#EFF6FF] dark:bg-[#1746D1]/20 border border-[#BFDBFE] dark:border-blue-500/30 text-xs flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 text-[#1746D1] dark:text-cyan-400" />
              <span className="font-bold text-[#0B1B55] dark:text-white tabular-nums">Năm học {operatingAcademicYear}</span>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-[#ECFDF5] dark:bg-emerald-500/15 border border-[#A7F3D0] dark:border-emerald-500/30 text-xs text-[#047857] dark:text-emerald-300 font-bold flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Hệ thống ổn định</span>
            </div>
          </div>
        </div>
      </div>

      <AdminDashboardClient
        initialProfiles={profilesData}
        auditLogs={mergedAuditLogs}
        studyLogs={studyLogsData}
        studyProgress={studyProgressData}
        studentDetails={studentDetailsData}
        lessons={lessonsRes.data || []}
        initialClasses={classesRes.data || []}
        subjects={subjectsRes.data || []}
        initialTeacherClasses={teacherClassesRes.data || []}
        exams={examsRes.data || []}
        questions={questionsData}
        examResults={examResultsData}
        examMetadataStore={metadataStore}
        token={token}
        currentUserId={currentUserId}
        viewMode="home"
      />
    </div>
  );
}
