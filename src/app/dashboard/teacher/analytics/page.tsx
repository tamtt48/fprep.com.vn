import { getSupabaseServerClient, verifySessionToken, fetchAllRows, fetchAllRowsByIds } from '@/lib/supabase';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import Link from 'next/link';
import {
  ArrowLeft, BarChart3, Users, GraduationCap, ClipboardList,
  Send, CheckCircle2, Clock, TrendingUp, ShieldCheck, ArrowUpRight
} from 'lucide-react';
import AnnouncementManager from '../AnnouncementManager';
import AdminElectiveStatsSection from '@/components/admin/AdminElectiveStatsSection';
import { getExamMetadataStore } from '@/lib/examAssignmentsStore';

export const dynamic = 'force-dynamic';

export default async function TeacherAnalyticsPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get('supabase-jwt')?.value || '';
  if (!token) redirect('/');

  const payload = verifySessionToken(token);
  if (!payload || !payload.sub) redirect('/');

  const teacherId = payload.sub;
  const teacherEmail = payload.email || '';
  const supabase = await getSupabaseServerClient();

  const [
    profileRes,
    assignmentsRes,
    announcementsRes,
    studentSettingsLogsData,
    allSubjectsRes,
  ] = await Promise.all([
    supabase.from('profiles').select('role, email').eq('id', teacherId).maybeSingle(),
    supabase.from('teacher_classes').select('*, classes(*), subjects(*)').eq('teacher_id', teacherId),
    supabase.from('announcements').select('*').or(`target_type.eq.all,target_type.eq.teachers,and(target_type.eq.individual,target_user_id.eq.${teacherId}),target_type.is.null`).order('created_at', { ascending: false }),
    fetchAllRows(
      (from, to) =>
        supabase
          .from('audit_logs')
          .select('target_id, target_table, action, new_values, created_at', { count: 'exact' })
          .eq('target_table', 'student_details')
          .eq('action', 'UPDATE_STUDENT_PROFILE_SETTINGS')
          .order('created_at', { ascending: false })
          .order('id', { ascending: true })
          .range(from, to),
      1000,
      10000
    ),
    supabase.from('subjects').select('id, name, group_type').order('name'),
  ]);

  const userRole = profileRes.data?.role || payload.role || 'teacher';
  const assignments = assignmentsRes.data || [];
  const announcements = announcementsRes.data || [];
  const allSubjects = allSubjectsRes.data || [];

  const classIds = Array.from(new Set(assignments.map((a: any) => a.class_id).filter(Boolean)));
  const teacherClassesMap = new Map<string, any>();
  assignments.forEach((a: any) => {
    if (a.classes?.id && !teacherClassesMap.has(a.classes.id)) {
      teacherClassesMap.set(a.classes.id, a.classes);
    }
  });
  const teacherClasses = Array.from(teacherClassesMap.values());
  const subjectIds = Array.from(new Set(assignments.map((a: any) => a.subject_id).filter(Boolean)));
  const assignedSubjects: string[] = Array.from(new Set(assignments.map((a: any) => a.subjects?.name).filter(Boolean)));
  const assignedClasses: string[] = Array.from(new Set(assignments.map((a: any) => a.classes?.name).filter(Boolean)));

  const [studentsData, chaptersRes, examsRes, allExamsRes, examAssignmentsRes, metadataStore] = await Promise.all([
    fetchAllRowsByIds(
      classIds,
      (chunk, from, to) =>
        supabase
          .from('student_details')
          .select('student_id, full_name, mshs, class_id, classes(id, name, group_type, academic_year)', { count: 'exact' })
          .in('class_id', chunk)
          .order('student_id', { ascending: true })
          .range(from, to)
    ),
    supabase.from('chapters').select('id, subject_id, lessons(id, title)').in('subject_id', subjectIds.length > 0 ? subjectIds : [crypto.randomUUID()]),
    supabase.from('exams').select('id, title, duration_minutes, created_at, subject_id, exam_type').in('subject_id', subjectIds.length > 0 ? subjectIds : [crypto.randomUUID()]),
    supabase.from('exams').select('id, title, subject_id, exam_type'),
    supabase.from('exam_assignments').select('id, exam_id, class_id, teacher_id, due_date, start_date, created_at, classes(id, name, group_type)').in('class_id', classIds.length > 0 ? classIds : [crypto.randomUUID()]),
    getExamMetadataStore(),
  ]);

  const students = studentsData || [];
  const studentIds = students.map((s: any) => s.student_id);
  const chapters = chaptersRes.data || [];
  const exams = examsRes.data || [];
  const allExams = allExamsRes.data || exams;
  const subjectExamIdSet = new Set(exams.map((e: any) => e.id));
  const subjectLessonIdSet = new Set(chapters.flatMap((c: any) => (c.lessons || []).map((l: any) => l.id)));

  const dbAssignments = examAssignmentsRes.data || [];
  const storedAssignments = (metadataStore.assignments || []).filter((a: any) =>
    classIds.includes(a.class_id) || a.teacher_id === teacherId
  );
  const assignmentMap = new Map<string, any>();
  dbAssignments.forEach((a: any) => assignmentMap.set(`${a.exam_id}_${a.class_id}`, a));
  storedAssignments.forEach((a: any) => assignmentMap.set(`${a.exam_id}_${a.class_id}`, a));
  const allAssignments = Array.from(assignmentMap.values());

  let examResults: any[] = [];
  let rawAllExamResults: any[] = [];
  let recentProgressWithNames: any[] = [];
  let rawAllStudyLogs: any[] = [];
  let rawAllStudyProgress: any[] = [];

  if (studentIds.length > 0) {
    const [rawResultsData, recentProgRes, rawStudyLogsData, rawAllProgData] = await Promise.all([
      fetchAllRowsByIds(
        studentIds,
        (chunk, from, to) =>
          supabase
            .from('exam_results')
            .select('id, exam_id, student_id, score, created_at, exams(id, title, subject_id, exam_type)', { count: 'exact' })
            .in('student_id', chunk)
            .order('created_at', { ascending: false })
            .order('id', { ascending: true })
            .range(from, to)
      ),
      supabase.from('study_progress').select('id, student_id, lesson_id, completed, last_accessed_at, lessons(id, title)').in('student_id', studentIds.slice(0, 150)).eq('completed', true).order('last_accessed_at', { ascending: false }).limit(5),
      fetchAllRowsByIds(
        studentIds,
        (chunk, from, to) =>
          supabase
            .from('study_logs')
            .select('id, student_id, lesson_id, duration_seconds', { count: 'exact' })
            .in('student_id', chunk)
            .order('id', { ascending: true })
            .range(from, to)
      ),
      fetchAllRowsByIds(
        studentIds,
        (chunk, from, to) =>
          supabase
            .from('study_progress')
            .select('id, student_id, lesson_id, completed', { count: 'exact' })
            .in('student_id', chunk)
            .order('id', { ascending: true })
            .range(from, to)
      ),
    ]);

    const rawResults = rawResultsData || [];
    rawAllExamResults = rawResults;
    examResults = subjectIds.length > 0
      ? rawResults.filter((r: any) => {
          const joinedSubId = Array.isArray(r.exams) ? r.exams[0]?.subject_id : r.exams?.subject_id;
          return subjectExamIdSet.has(r.exam_id) || (joinedSubId && subjectIds.includes(joinedSubId));
        })
      : rawResults;

    rawAllStudyLogs = (rawStudyLogsData || []).filter(
      (l: any) => subjectLessonIdSet.size === 0 || !l.lesson_id || subjectLessonIdSet.has(l.lesson_id)
    );
    rawAllStudyProgress = (rawAllProgData || []).filter(
      (p: any) => subjectLessonIdSet.size === 0 || !p.lesson_id || subjectLessonIdSet.has(p.lesson_id)
    );

    recentProgressWithNames = (recentProgRes.data || []).map((prog: any) => {
      const student = students.find((s: any) => s.student_id === prog.student_id);
      const clsObj = Array.isArray(student?.classes) ? student.classes[0] : student?.classes;
      return {
        ...prog,
        student_name: student?.full_name || 'Học sinh',
        class_name: clsObj?.name || '',
      };
    });
  }

  const totalClassesCount = classIds.length;
  const totalStudentsCount = students.length;
  const totalExamsCreated = exams.length;
  const totalAssignedCount = allAssignments.length;
  const completedSubmissionsCount = examResults.length;
  const totalExpectedSubmissions = totalAssignedCount * (totalStudentsCount || 1);
  const pendingSubmissionsCount = Math.max(0, totalExpectedSubmissions - completedSubmissionsCount);

  const scores = examResults.map((r: any) => Number(r.score || 0));
  const averageScore = scores.length > 0
    ? (scores.reduce((a: number, b: number) => a + b, 0) / scores.length).toFixed(1)
    : '0.0';
  const completionRate = totalExpectedSubmissions > 0
    ? Math.min(100, Math.round((completedSubmissionsCount / totalExpectedSubmissions) * 100))
    : (completedSubmissionsCount > 0 ? 100 : 0);

  const distribution = {
    excellent: scores.filter((s: number) => s >= 9.0).length,
    good: scores.filter((s: number) => s >= 8.0 && s < 9.0).length,
    fair: scores.filter((s: number) => s >= 6.5 && s < 8.0).length,
    average: scores.filter((s: number) => s >= 5.0 && s < 6.5).length,
    weak: scores.filter((s: number) => s < 5.0).length,
  };
  const totalScoresCount = scores.length || 1;
  const distPercent = {
    excellent: Math.round((distribution.excellent / totalScoresCount) * 100),
    good: Math.round((distribution.good / totalScoresCount) * 100),
    fair: Math.round((distribution.fair / totalScoresCount) * 100),
    average: Math.round((distribution.average / totalScoresCount) * 100),
    weak: Math.round((distribution.weak / totalScoresCount) * 100),
  };

  return (
    <div className="space-y-6 w-full animate-fade-in font-body pb-10">
      <div>
        <Link
          href="/dashboard/teacher"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1746D1] dark:text-cyan-400 hover:underline mb-2"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Quay lại Trang chủ
        </Link>
        <h1 className="text-xl sm:text-2xl font-black font-heading text-[#14213D] dark:text-white flex items-center gap-2 m-0">
          <BarChart3 className="h-5 w-5 text-[#1746D1] dark:text-cyan-400" /> Thống Kê &amp; Phổ Điểm Giảng Dạy
        </h1>
        <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400 m-0 mt-0.5">
          Tổng quan dữ liệu khảo thí, phổ điểm theo lớp, hoạt động học sinh và thống kê môn tự chọn.
        </p>
      </div>

      {/* 6 THẺ THỐNG KÊ */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#0B1B55]/90 border border-[#E2E8F0] dark:border-[#1B317A] shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-[#64748B] dark:text-slate-400 uppercase tracking-wider">Lớp phụ trách</span>
            <div className="p-2 rounded-xl bg-[#1746D1]/10 text-[#1746D1] dark:bg-cyan-500/20 dark:text-cyan-400"><Users className="w-4 h-4" /></div>
          </div>
          <div className="text-2xl font-black font-heading text-[#14213D] dark:text-white">{totalClassesCount} <span className="text-xs font-semibold text-[#64748B]">lớp</span></div>
          <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-1 truncate m-0">{assignedClasses.slice(0, 2).join(', ')}{assignedClasses.length > 2 ? '...' : ''}</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#0B1B55]/90 border border-[#E2E8F0] dark:border-[#1B317A] shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-[#64748B] dark:text-slate-400 uppercase tracking-wider">Tổng học sinh</span>
            <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400"><GraduationCap className="w-4 h-4" /></div>
          </div>
          <div className="text-2xl font-black font-heading text-[#14213D] dark:text-white">{totalStudentsCount} <span className="text-xs font-semibold text-[#64748B]">HS</span></div>
          <p className="text-[11px] text-cyan-600 dark:text-cyan-400 mt-1 font-semibold m-0">Toàn bộ danh sách</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#0B1B55]/90 border border-[#E2E8F0] dark:border-[#1B317A] shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-[#64748B] dark:text-slate-400 uppercase tracking-wider">Đề thi biên soạn</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"><ClipboardList className="w-4 h-4" /></div>
          </div>
          <div className="text-2xl font-black font-heading text-[#14213D] dark:text-white">{totalExamsCreated} <span className="text-xs font-semibold text-[#64748B]">đề</span></div>
          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 font-semibold m-0">Ngân hàng đề thi</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#0B1B55]/90 border border-[#E2E8F0] dark:border-[#1B317A] shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-[#64748B] dark:text-slate-400 uppercase tracking-wider">Lượt giao bài</span>
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400"><Send className="w-4 h-4" /></div>
          </div>
          <div className="text-2xl font-black font-heading text-[#14213D] dark:text-white">{totalAssignedCount} <span className="text-xs font-semibold text-[#64748B]">lượt</span></div>
          <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-1 m-0">Đã giao cho các lớp</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#0B1B55]/90 border border-[#E2E8F0] dark:border-[#1B317A] shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-[#64748B] dark:text-slate-400 uppercase tracking-wider">Bài nộp hoàn thành</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"><CheckCircle2 className="w-4 h-4" /></div>
          </div>
          <div className="text-2xl font-black font-heading text-emerald-600 dark:text-emerald-400">{completedSubmissionsCount} <span className="text-xs font-semibold text-[#64748B]">bài</span></div>
          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 font-semibold m-0">{completionRate}% tỷ lệ nộp</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#0B1B55]/90 border border-[#E2E8F0] dark:border-[#1B317A] shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-[#64748B] dark:text-slate-400 uppercase tracking-wider">Đang chờ nộp</span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400"><Clock className="w-4 h-4" /></div>
          </div>
          <div className="text-2xl font-black font-heading text-amber-600 dark:text-amber-400">{pendingSubmissionsCount} <span className="text-xs font-semibold text-[#64748B]">lượt</span></div>
          <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1 font-semibold m-0">Học sinh chưa nộp</p>
        </div>
      </div>

      {/* PHỔ ĐIỂM + HOẠT ĐỘNG GẦN ĐÂY */}
      <div className="grid gap-6 md:grid-cols-12 items-start">
        <div className="md:col-span-8 space-y-6">
          <div className="bg-white dark:bg-[#0B1B55]/90 border border-[#E2E8F0] dark:border-[#1B317A] rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E2E8F0] dark:border-[#1B317A] pb-3">
              <div>
                <h3 className="font-bold font-heading text-base text-[#14213D] dark:text-white flex items-center gap-2 m-0">
                  <TrendingUp className="h-5 w-5 text-[#1746D1] dark:text-cyan-400" /> Phân tích chất lượng khảo thí &amp; Phổ điểm
                </h3>
                <p className="text-xs text-[#64748B] dark:text-slate-400 m-0 mt-0.5">Dựa trên {scores.length} bài thi học sinh đã nộp trong hệ thống</p>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-[#64748B] uppercase font-bold block">Điểm trung bình</span>
                <span className="text-xl font-black font-heading text-[#1746D1] dark:text-cyan-400">{averageScore} / 10.0</span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-[#14213D] dark:text-white">
                <span>Phân bố mức điểm học sinh</span>
                <span className="text-[#64748B] font-semibold">Tỷ lệ đạt chuẩn: {100 - distPercent.weak}%</span>
              </div>
              <div className="h-4 w-full rounded-full bg-[#E2E8F0] dark:bg-slate-800 flex overflow-hidden p-0.5 shadow-inner">
                {distPercent.excellent > 0 && <div style={{ width: `${distPercent.excellent}%` }} className="bg-purple-500 h-full first:rounded-l-full last:rounded-r-full" />}
                {distPercent.good > 0 && <div style={{ width: `${distPercent.good}%` }} className="bg-emerald-500 h-full first:rounded-l-full last:rounded-r-full" />}
                {distPercent.fair > 0 && <div style={{ width: `${distPercent.fair}%` }} className="bg-blue-500 h-full first:rounded-l-full last:rounded-r-full" />}
                {distPercent.average > 0 && <div style={{ width: `${distPercent.average}%` }} className="bg-amber-400 h-full first:rounded-l-full last:rounded-r-full" />}
                {distPercent.weak > 0 && <div style={{ width: `${distPercent.weak}%` }} className="bg-rose-500 h-full first:rounded-l-full last:rounded-r-full" />}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 text-xs">
                <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-500/10 border border-purple-200 dark:border-purple-500/20">
                  <span className="block text-[10px] text-purple-700 dark:text-purple-300 font-bold">Xuất sắc (≥9)</span>
                  <strong className="text-xs text-[#14213D] dark:text-white">{distribution.excellent} HS ({distPercent.excellent}%)</strong>
                </div>
                <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20">
                  <span className="block text-[10px] text-emerald-700 dark:text-emerald-300 font-bold">Giỏi (8-8.9)</span>
                  <strong className="text-xs text-[#14213D] dark:text-white">{distribution.good} HS ({distPercent.good}%)</strong>
                </div>
                <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20">
                  <span className="block text-[10px] text-blue-700 dark:text-blue-300 font-bold">Khá (6.5-7.9)</span>
                  <strong className="text-xs text-[#14213D] dark:text-white">{distribution.fair} HS ({distPercent.fair}%)</strong>
                </div>
                <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20">
                  <span className="block text-[10px] text-amber-700 dark:text-amber-300 font-bold">TB (5-6.4)</span>
                  <strong className="text-xs text-[#14213D] dark:text-white">{distribution.average} HS ({distPercent.average}%)</strong>
                </div>
                <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20">
                  <span className="block text-[10px] text-rose-700 dark:text-rose-300 font-bold">Yếu (&lt;5)</span>
                  <strong className="text-xs text-[#14213D] dark:text-white">{distribution.weak} HS ({distPercent.weak}%)</strong>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#1B317A]">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-[#14213D] dark:text-white uppercase tracking-wider">Tiến độ &amp; Điểm số theo lớp giảng dạy</span>
                <Link href="/dashboard/teacher/students" className="text-xs font-bold text-[#1746D1] dark:text-cyan-400 hover:underline">Xem chi tiết sổ điểm &rarr;</Link>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {assignments.map((asg: any) => {
                  const cls = asg.classes;
                  if (!cls) return null;
                  const clsStudents = students.filter((s: any) => s.class_id === cls.id);
                  const clsStudentIds = new Set(clsStudents.map((s: any) => s.student_id));
                  const clsResults = examResults.filter((r: any) => clsStudentIds.has(r.student_id));
                  const clsScores = clsResults.map((r: any) => Number(r.score || 0));
                  const clsAvg = clsScores.length > 0 ? (clsScores.reduce((a: number, b: number) => a + b, 0) / clsScores.length).toFixed(1) : 'Chưa có';
                  return (
                    <div key={asg.id} className="p-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#1B317A] bg-[#F8FAFC] dark:bg-[#0D226B]/30 flex items-center justify-between">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-sm text-[#14213D] dark:text-white">{cls.name}</span>
                          <span className="text-[10px] bg-[#E7F1FF] text-[#1746D1] font-bold px-2 py-0.5 rounded-full border border-[#B6D4FE]">{asg.subjects?.name || 'Môn học'}</span>
                        </div>
                        <p className="text-[11px] text-[#64748B] dark:text-slate-400 m-0">Sĩ số: <strong className="text-[#14213D] dark:text-white">{clsStudents.length}</strong> HS &bull; {clsResults.length} bài đã nộp</p>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-[#64748B] uppercase font-bold block">Điểm TB</span>
                        <span className="text-base font-black font-heading text-[#1746D1] dark:text-cyan-400">{clsAvg}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-[#0B1B55]/90 border border-[#E2E8F0] dark:border-[#1B317A] rounded-2xl p-5 sm:p-6 shadow-sm">
            <AnnouncementManager initialAnnouncements={announcements} userRole={userRole} token={token} userEmail={teacherEmail} />
          </div>
        </div>

        <div className="md:col-span-4 space-y-6">
          <div className="bg-white dark:bg-[#0B1B55]/90 border border-[#E2E8F0] dark:border-[#1B317A] rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#1B317A] pb-3">
              <h2 className="text-base font-bold font-heading flex items-center gap-2 m-0 text-[#14213D] dark:text-white">
                <Clock className="h-4.5 w-4.5 text-[#1746D1] dark:text-cyan-400" /> Hoạt động gần đây
              </h2>
              <span className="text-[10px] text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full font-bold">Mới nhất</span>
            </div>
            {recentProgressWithNames.length === 0 ? (
              <p className="text-xs text-[#64748B] italic m-0 py-4 text-center">Chưa có hoạt động học tập mới.</p>
            ) : (
              <div className="space-y-3">
                {recentProgressWithNames.map((prog: any) => (
                  <div key={prog.id} className="p-3.5 bg-[#F8FAFC] dark:bg-[#0D226B]/50 rounded-xl border border-[#E2E8F0] dark:border-[#1B317A] flex items-start gap-3">
                    <div className="h-8 w-8 rounded-full bg-[#1746D1]/10 text-[#1746D1] dark:bg-cyan-500/20 dark:text-cyan-300 flex items-center justify-center shrink-0 text-xs font-bold mt-0.5">
                      {prog.student_name?.[0]?.toUpperCase() || 'H'}
                    </div>
                    <div className="min-w-0 space-y-1 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-xs text-[#14213D] dark:text-white">{prog.student_name}</span>
                        {prog.class_name && <span className="text-[10px] bg-[#E7F1FF] text-[#1746D1] font-bold px-1.5 py-0.5 rounded">{prog.class_name}</span>}
                      </div>
                      <p className="text-[11px] text-[#475569] dark:text-slate-300 truncate m-0">{prog.lessons?.title}</p>
                      <span className="inline-block text-[10px] text-[#16A36A] dark:text-emerald-400 font-bold">Hoàn thành bài giảng</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-gradient-to-br from-[#1746D1]/10 via-[#087CFF]/5 to-transparent border border-[#087CFF]/20 rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-[#1746D1] dark:text-cyan-300">
              <ShieldCheck className="h-5 w-5" />
              <h4 className="font-bold text-xs uppercase tracking-wider m-0">Chuẩn Khảo Thí 2026</h4>
            </div>
            <p className="text-xs text-[#475569] dark:text-slate-300 leading-relaxed m-0 font-medium">
              Đề thi tạo bởi Thầy/Cô tự động áp dụng ma trận 3 dạng thức mới của Bộ GD&amp;ĐT.
            </p>
            <Link href="/guide" className="text-xs font-bold text-[#1746D1] dark:text-cyan-400 hover:underline flex items-center gap-1">
              Xem hướng dẫn khảo thí FPREP <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* THỐNG KÊ MÔN TỰ CHỌN */}
      <AdminElectiveStatsSection
        sectionId="teacher-elective-stats"
        studentDetails={students}
        classes={teacherClasses}
        subjects={allSubjects}
        auditLogs={studentSettingsLogsData}
        exams={allExams}
        examResults={rawAllExamResults}
        studyLogs={rawAllStudyLogs}
        studyProgress={rawAllStudyProgress}
        teacherSubjectNames={assignedSubjects}
      />
    </div>
  );
}
