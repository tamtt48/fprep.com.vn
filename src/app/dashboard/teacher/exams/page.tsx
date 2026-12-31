import React from 'react';
import { getSupabaseServerClient, verifySessionToken, fetchAllRows } from '@/lib/supabase';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import TeacherExamsClient from './TeacherExamsClient';
import { ClipboardList } from 'lucide-react';
import { getExamMetadataStore } from '@/lib/examAssignmentsStore';

export const dynamic = 'force-dynamic';

export default async function TeacherExamsPage() {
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

  // 1. Lấy thông tin vai trò, danh sách lớp và môn học phụ trách
  const [
    profileRes,
    assignmentsRes,
    allSubjectsRes,
    allClassesRes
  ] = await Promise.all([
    supabase.from('profiles').select('role').eq('id', teacherId).single(),
    supabase.from('teacher_classes').select('*, classes(*), subjects(*)').eq('teacher_id', teacherId),
    supabase.from('subjects').select('*'),
    supabase.from('classes').select('*')
  ]);

  const userRole = profileRes.data?.role || payload.role || 'teacher';
  const isSystemAdmin = userRole === 'admin';
  const assignments = assignmentsRes.data || [];
  const allSubjects = allSubjectsRes.data || [];
  const allClasses = allClassesRes.data || [];

  // Lọc các môn học được phân công cho Giáo viên
  const assignedSubjectsMap = new Map<string, any>();
  assignments.forEach((a: any) => {
    if (a.subject_id && a.subjects) {
      assignedSubjectsMap.set(a.subject_id, a.subjects);
    }
  });

  const assignedSubjects = Array.from(assignedSubjectsMap.values());

  // NGUYÊN TẮC: Giáo viên môn nào thì CHỈ ĐƯỢC soạn đề và quản lý đề thi môn đó!
  // Chỉ tài khoản System Admin mới được quản lý tất cả các môn.
  const allowedSubjects = isSystemAdmin
    ? allSubjects
    : assignedSubjects;

  const subjectIds = allowedSubjects.map((s: any) => s.id);
  const teacherClassIds = assignments.map((a: any) => a.class_id).filter(Boolean);
  const allowedClasses = teacherClassIds.length > 0
    ? allClasses.filter((c: any) => teacherClassIds.includes(c.id))
    : (isSystemAdmin ? allClasses : []);

  // 2. Lấy toàn bộ đề thi, chương học của ĐÚNG CÁC MÔN ĐƯỢC PHÂN CÔNG
  const [
    examsRes,
    allChaptersRes,
    studentsRes
  ] = await Promise.all([
    supabase.from('exams').select('id, subject_id, lesson_id, title, duration_minutes, exam_type, created_at, subjects(name)').in('subject_id', subjectIds.length > 0 ? subjectIds : [crypto.randomUUID()]).order('created_at', { ascending: false }),
    supabase.from('chapters').select('id, subject_id, title, order_index, lessons(id, chapter_id, title, order_index)').in('subject_id', subjectIds.length > 0 ? subjectIds : [crypto.randomUUID()]),
    supabase.from('student_details').select('student_id, full_name, mshs, class_id, classes(id, name, group_type)').in('class_id', teacherClassIds.length > 0 ? teacherClassIds : (isSystemAdmin && allClasses.length > 0 ? allClasses.map((c: any) => c.id) : [crypto.randomUUID()]))
  ]);

  const exams = examsRes.data || [];
  const chapters = allChaptersRes.data || [];
  const students = studentsRes.data || [];
  const examIds = exams.map((e: any) => e.id);

  // 3. Lấy TOÀN BỘ câu hỏi, kết quả thi (vượt giới hạn 1000 dòng mặc định của Supabase), phân công giao bài và tác giả đề
  const safeExamIds = examIds.length > 0 ? examIds : [crypto.randomUUID()];
  const [
    questionsData,
    examResultsData,
    examAssignmentsRes,
    metadataStore,
    authorLogsRes
  ] = await Promise.all([
    fetchAllRows(
      (from, to) =>
        supabase
          .from('questions')
          .select('id, exam_id, content, question_type, options, correct_option_index, correct_answer, explanation, level, points, order_index', { count: 'exact' })
          .in('exam_id', safeExamIds)
          .order('id', { ascending: true })
          .range(from, to),
      1000,
      20000
    ),
    fetchAllRows(
      (from, to) =>
        supabase
          .from('exam_results')
          .select('id, exam_id, student_id, score, correct_answers, total_questions, time_spent_seconds, answers, created_at', { count: 'exact' })
          .in('exam_id', safeExamIds)
          .order('created_at', { ascending: false })
          .order('id', { ascending: true })
          .range(from, to),
      1000,
      30000
    ),
    supabase.from('exam_assignments').select('*, classes(*)').in('exam_id', safeExamIds),
    getExamMetadataStore(),
    supabase
      .from('audit_logs')
      .select('actor_id, target_id, new_values, created_at')
      .eq('target_table', 'exams')
      .eq('action', 'RECORD_EXAM_AUTHOR')
      .in('target_id', safeExamIds)
      .order('created_at', { ascending: false })
      .limit(500)
  ]);

  // Hợp nhất tác giả đề thi từ metadataStore (chính) và audit_logs (dự phòng)
  const resolvedExamAuthors: Record<string, string> = {};
  const examIdSet = new Set<string>(examIds);

  Object.entries(metadataStore.exam_authors || {}).forEach(([eid, tid]) => {
    if (examIdSet.has(eid) && tid) {
      resolvedExamAuthors[eid] = tid;
    }
  });

  (authorLogsRes.data || []).forEach((log: any) => {
    const eid = log?.target_id || log?.new_values?.exam_id;
    const tid = log?.new_values?.teacher_id || log?.actor_id;
    if (eid && tid && examIdSet.has(eid) && !resolvedExamAuthors[eid]) {
      resolvedExamAuthors[eid] = tid;
    }
  });

  // Lấy thông tin email/tên của các giáo viên đóng góp đề thi (cùng giáo viên hiện tại)
  const contributorIds = Array.from(
    new Set<string>([teacherId, ...Object.values(resolvedExamAuthors)].filter(Boolean))
  );
  const { data: contributorProfilesData } = contributorIds.length > 0
    ? await supabase
        .from('profiles')
        .select('id, email, role')
        .in('id', contributorIds)
    : { data: [] };
  const contributorProfiles = contributorProfilesData || [];

  // Hợp nhất phân công từ Store bền vững Supabase Cloud
  const dbAssignments = examAssignmentsRes.data || [];
  const storedAssignments = metadataStore.assignments.map(a => {
    const matchedClass = allClasses.find((c: any) => c.id === a.class_id);
    return {
      ...a,
      classes: matchedClass || { id: a.class_id, name: 'Lớp học' }
    };
  });

  // Hợp nhất tránh trùng lặp
  const mergedAssignmentsMap = new Map<string, any>();
  dbAssignments.forEach((item: any) => {
    mergedAssignmentsMap.set(`${item.exam_id}_${item.class_id}`, item);
  });
  storedAssignments.forEach((item: any) => {
    mergedAssignmentsMap.set(`${item.exam_id}_${item.class_id}`, item);
  });
  const finalExamAssignments = Array.from(mergedAssignmentsMap.values());

  return (
    <div className="space-y-5 w-full animate-fade-in">
      {/* HEADER QUẢN LÝ & SOẠN ĐỀ THI */}
      <div className="relative overflow-hidden rounded-xl bg-white dark:bg-[#0B1B55]/90 border border-[#E2E8F0] dark:border-[#1B317A] shadow-[0_2px_10px_-3px_rgba(15,23,42,0.07)]">
        <div className="h-[3px] w-full bg-gradient-to-r from-[#059669] to-[#10B981]" />
        <div className="px-5 py-4 sm:px-6 sm:py-5 flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#059669] to-[#10B981] text-white shadow-[0_6px_14px_-4px_rgba(5,150,105,0.5)] flex items-center justify-center shrink-0">
            <ClipboardList className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[#047857] dark:text-emerald-400">
              {allowedSubjects.length > 0
                ? `Ngân hàng đề môn: ${allowedSubjects.map(s => s.name).join(', ')}`
                : 'Ngân hàng đề thi & khảo thí'}
            </span>
            <h1 className="text-lg sm:text-xl font-extrabold font-heading text-[#0B1B55] dark:text-white tracking-tight m-0">
              Biên Soạn &amp; Quản Lý Đề Thi
            </h1>
            <p className="text-xs sm:text-[13px] text-[#475569] dark:text-slate-300 m-0 mt-0.5">
              Soạn đề định kỳ, thi thử THPTQG &amp; V-SAT, giao bài cho lớp và lấy link trực tiếp gửi học sinh.
            </p>
          </div>
        </div>
      </div>

      {allowedSubjects.length === 0 ? (
        <div className="bg-card border border-amber-500/30 rounded-2xl p-8 text-center space-y-3 shadow-xs">
          <div className="w-12 h-12 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
            <ClipboardList className="h-6 w-6" />
          </div>
          <h2 className="text-base font-bold text-foreground">Chưa có phân công môn học</h2>
          <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
            Tài khoản của Thầy/Cô chưa được phân công môn học giảng dạy nào trên hệ thống. 
            Theo quy định, Thầy/Cô chỉ được biên soạn và quản lý đề thi cho môn học được phân công. 
            Vui lòng liên hệ Quản trị viên để được gán môn học trước khi bắt đầu tạo đề thi.
          </p>
        </div>
      ) : (
        <TeacherExamsClient
          exams={exams as any}
          questions={questionsData as any}
          examResults={examResultsData as any}
          examAssignments={finalExamAssignments}
          assignments={assignments}
          allSubjects={allowedSubjects}
          allClasses={allowedClasses}
          students={students}
          chapters={chapters}
          token={token}
          teacherId={teacherId}
          examAuthors={resolvedExamAuthors}
          authorProfiles={contributorProfiles}
        />
      )}
    </div>
  );
}
