import React from 'react';
import { getSupabaseServerClient, verifySessionToken, fetchAllRows } from '@/lib/supabase';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import TeacherDashboardClient from '../TeacherDashboardClient';
import { BookOpen } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function TeacherMaterialsPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get('supabase-jwt')?.value || '';
  if (!token) {
    redirect('/');
  }

  const payload = verifySessionToken(token);
  if (!payload || !payload.sub) {
    redirect('/');
  }
  const teacherId = payload.sub;

  const supabase = await getSupabaseServerClient();

  // 1. Lấy thông tin vai trò, danh sách lớp & môn học phân công, và toàn bộ danh mục môn học
  const [
    profileRes,
    assignmentsRes,
    allSubjectsRes
  ] = await Promise.all([
    supabase.from('profiles').select('role').eq('id', teacherId).single(),
    supabase.from('teacher_classes').select('*, classes(*), subjects(*)').eq('teacher_id', teacherId),
    supabase.from('subjects').select('*')
  ]);

  const userRole = profileRes.data?.role || payload.role || 'teacher';
  const isSystemAdmin = userRole === 'admin';
  const assignments = assignmentsRes.data || [];
  const allSubjects = allSubjectsRes.data || [];

  // Lấy các môn học mà giáo viên này ĐƯỢC PHÂN CÔNG GIẢNG DẠY
  const assignedSubjectsMap = new Map<string, any>();
  assignments.forEach((a: any) => {
    if (a.subject_id && a.subjects) {
      assignedSubjectsMap.set(a.subject_id, a.subjects);
    }
  });

  const assignedSubjects = Array.from(assignedSubjectsMap.values());

  // NGUYÊN TẮC QUAN TRỌNG: Giáo viên môn nào thì CHỈ ĐƯỢC soạn bài và xem học liệu môn đó!
  // Chỉ tài khoản Quản trị viên (Admin) mới có quyền truy cập toàn bộ môn học.
  const allowedSubjects = isSystemAdmin
    ? allSubjects
    : assignedSubjects;

  const subjectIds = allowedSubjects.map((s: any) => s.id);
  const classIds = assignments.map((a: any) => a.class_id).filter(Boolean);

  // 2. TỐI ƯU TRUY VẤN SONG SONG BẰNG PROMISE.ALL - CHỈ LẤY DỮ LIỆU CỦA MÔN ĐƯỢC PHÂN CÔNG
  const [
    studentsRes,
    chaptersRes,
    examsRes
  ] = await Promise.all([
    supabase.from('student_details').select('*, classes(*)').in('class_id', classIds.length > 0 ? classIds : [crypto.randomUUID()]),
    supabase.from('chapters').select('*, lessons(*, lesson_materials(*))').in('subject_id', subjectIds.length > 0 ? subjectIds : [crypto.randomUUID()]).order('order_index', { ascending: true }),
    supabase.from('exams').select('*').in('subject_id', subjectIds.length > 0 ? subjectIds : [crypto.randomUUID()])
  ]);

  const students = studentsRes.data || [];
  const chapters = chaptersRes.data || [];
  const exams = examsRes.data || [];
  const studentIds = students.map((s: any) => s.student_id);
  const examIds = exams.map((e: any) => e.id);

  // 3. Lấy tiến độ, logs, kết quả thi và câu hỏi song song (bỏ join lessons(*) nặng ở study_progress & study_logs)
  const [
    progressRes,
    logsRes,
    examResultsRes,
    questionsData
  ] = await Promise.all([
    supabase.from('study_progress').select('id, student_id, lesson_id, completed, last_accessed_at').in('student_id', studentIds.length > 0 ? studentIds : [crypto.randomUUID()]),
    supabase.from('study_logs').select('id, student_id, lesson_id, duration_seconds, created_at').in('student_id', studentIds.length > 0 ? studentIds : [crypto.randomUUID()]),
    supabase.from('exam_results').select('id, student_id, exam_id, score, correct_answers, total_questions, time_spent_seconds, created_at').in('student_id', studentIds.length > 0 ? studentIds : [crypto.randomUUID()]),
    fetchAllRows(
      (from, to) =>
        supabase
          .from('questions')
          .select('*', { count: 'exact' })
          .in('exam_id', examIds.length > 0 ? examIds : [crypto.randomUUID()])
          .order('id', { ascending: true })
          .range(from, to),
      1000,
      20000
    )
  ]);

  const totalLessons = chapters.reduce((acc: number, c: any) => acc + (c.lessons?.length || 0), 0);
  let totalMaterials = 0;
  chapters.forEach((chap: any) => {
    chap.lessons?.forEach((les: any) => {
      totalMaterials += (les.lesson_materials || []).filter((m: any) => m.title !== '__theory_markdown__').length;
    });
  });

  return (
    <div className="space-y-5 w-full animate-fade-in">
      {/* HEADER BIÊN SOẠN HỌC LIỆU */}
      <div className="relative overflow-hidden rounded-xl bg-white dark:bg-[#0B1B55]/90 border border-[#E2E8F0] dark:border-[#1B317A] shadow-[0_2px_10px_-3px_rgba(15,23,42,0.07)]">
        <div className="h-[3px] w-full bg-gradient-to-r from-[#0284C7] to-[#06B6D4]" />
        <div className="px-5 py-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#0284C7] to-[#06B6D4] text-white shadow-[0_6px_14px_-4px_rgba(2,132,199,0.5)] flex items-center justify-center shrink-0">
              <BookOpen className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-[#0369A1] dark:text-cyan-400">
                {allowedSubjects.length > 0
                  ? `Kho học liệu: ${allowedSubjects.map(s => s.name).join(', ')}`
                  : 'Kho học liệu & bài giảng'}
              </span>
              <h1 className="text-lg sm:text-xl font-extrabold font-heading text-[#0B1B55] dark:text-white tracking-tight m-0">
                Biên Soạn Bài Giảng &amp; Học Liệu
              </h1>
              <p className="text-xs sm:text-[13px] text-[#475569] dark:text-slate-300 m-0 mt-0.5">
                Quản lý cấu trúc chương hồi, lý thuyết LaTeX, video và tài liệu tự luyện.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
            <div className="bg-[#EFF6FF] dark:bg-[#1746D1]/20 border border-[#BFDBFE] dark:border-blue-500/30 px-3 py-1.5 rounded-lg text-center min-w-[68px]">
              <span className="block text-[10px] font-bold text-[#1746D1] dark:text-blue-300 uppercase">Chương</span>
              <span className="text-sm font-extrabold tabular-nums text-[#0B1B55] dark:text-white">{chapters.length}</span>
            </div>
            <div className="bg-[#F0F9FF] dark:bg-cyan-500/15 border border-[#BAE6FD] dark:border-cyan-500/30 px-3 py-1.5 rounded-lg text-center min-w-[68px]">
              <span className="block text-[10px] font-bold text-[#0369A1] dark:text-cyan-300 uppercase">Bài học</span>
              <span className="text-sm font-extrabold tabular-nums text-[#0369A1] dark:text-cyan-200">{totalLessons}</span>
            </div>
            <div className="bg-[#ECFDF5] dark:bg-emerald-500/15 border border-[#A7F3D0] dark:border-emerald-500/30 px-3 py-1.5 rounded-lg text-center min-w-[68px]">
              <span className="block text-[10px] font-bold text-[#047857] dark:text-emerald-300 uppercase">Tài liệu</span>
              <span className="text-sm font-extrabold tabular-nums text-[#047857] dark:text-emerald-200">{totalMaterials}</span>
            </div>
          </div>
        </div>
      </div>

      {allowedSubjects.length === 0 ? (
        <div className="bg-card border border-amber-500/30 rounded-2xl p-8 text-center space-y-3 shadow-xs">
          <div className="w-12 h-12 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
            <BookOpen className="h-6 w-6" />
          </div>
          <h2 className="text-base font-bold text-foreground">Chưa có phân công môn học</h2>
          <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
            Tài khoản của Thầy/Cô chưa được phân công môn học giảng dạy nào trên hệ thống. 
            Theo quy định, Thầy/Cô chỉ được biên soạn bài giảng cho môn học được phân công. 
            Vui lòng liên hệ Quản trị viên để được gán môn học trước khi bắt đầu soạn bài.
          </p>
        </div>
      ) : (
        <TeacherDashboardClient
          assignments={assignments || []}
          students={students}
          chapters={chapters}
          progress={progressRes.data || []}
          logs={logsRes.data || []}
          examResults={examResultsRes.data || []}
          exams={exams}
          questions={questionsData || []}
          allSubjects={allowedSubjects}
          token={token}
          teacherId={teacherId}
          viewMode="materials"
        />
      )}
    </div>
  );
}
