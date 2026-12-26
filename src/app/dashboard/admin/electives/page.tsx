import { getSupabaseServerClient, verifySessionToken, fetchAllRows } from '@/lib/supabase';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Target } from 'lucide-react';
import AdminElectiveStatsSection from '@/components/admin/AdminElectiveStatsSection';

export const dynamic = 'force-dynamic';

export default async function AdminElectivesPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get('supabase-jwt')?.value || '';
  if (!token) redirect('/');

  const payload = verifySessionToken(token);
  if (!payload || !payload.sub) redirect('/');
  if (payload.role !== 'admin') redirect('/dashboard');

  const supabase = await getSupabaseServerClient();

  const [
    studentElectiveLogsData,
    studyLogsData,
    studyProgressData,
    studentDetailsData,
    classesRes,
    subjectsRes,
    examsRes,
    examResultsData,
  ] = await Promise.all([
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
    supabase.from('classes').select('id, name, group_type, academic_year').order('name', { ascending: true }),
    supabase.from('subjects').select('id, name, group_type').order('name', { ascending: true }),
    supabase.from('exams').select('id, title, subject_id, exam_type, duration_minutes, created_at'),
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
  ]);

  return (
    <div className="space-y-5 w-full animate-fade-in pb-10">
      <div className="relative overflow-hidden rounded-xl bg-white dark:bg-[#0B1B55]/90 border border-[#E2E8F0] dark:border-[#1B317A] shadow-[0_2px_10px_-3px_rgba(15,23,42,0.07)]">
        <div className="h-[3px] w-full bg-gradient-to-r from-[#059669] to-[#10B981]" />
        <div className="px-5 py-4 sm:px-6 sm:py-5 flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#059669] to-[#10B981] text-white shadow-[0_6px_14px_-4px_rgba(5,150,105,0.5)] flex items-center justify-center shrink-0">
            <Target className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <Link
              href="/dashboard/admin"
              className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#047857] dark:text-emerald-400 hover:underline"
            >
              <ArrowLeft className="h-3 w-3" /> Quay lại Tổng quan
            </Link>
            <h1 className="text-lg sm:text-xl font-extrabold font-heading text-[#0B1B55] dark:text-white tracking-tight m-0">
              Thống Kê Môn Tự Chọn Tốt Nghiệp
            </h1>
            <p className="text-xs sm:text-[13px] text-[#475569] dark:text-slate-300 m-0 mt-0.5">
              Theo dõi danh sách học sinh đăng ký 2 môn tự chọn, tiến độ học tập và phân tầng kết quả khảo thí.
            </p>
          </div>
        </div>
      </div>

      <AdminElectiveStatsSection
        studentDetails={studentDetailsData || []}
        classes={classesRes.data || []}
        subjects={subjectsRes.data || []}
        auditLogs={studentElectiveLogsData || []}
        exams={examsRes.data || []}
        examResults={examResultsData || []}
        studyLogs={studyLogsData || []}
        studyProgress={studyProgressData || []}
      />
    </div>
  );
}
