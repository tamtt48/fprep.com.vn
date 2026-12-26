import { getSupabaseServerClient, verifySessionToken, fetchAllRows, fetchAllRowsByIds } from '@/lib/supabase';
import { META_STORE_TITLE } from '@/lib/examAssignmentsStore';
import { redirect } from 'next/navigation';
import { 
  GraduationCap, Bell, Calendar, BookOpen, Users, 
  Clock, CheckCircle, ChevronRight, Award, MessageSquare,
  FileText, ShieldCheck, ClipboardList, Plus, BarChart3,
  TrendingUp, CheckCircle2, AlertCircle, Sparkles, Send,
  HelpCircle, Layers, ArrowUpRight
} from 'lucide-react';
import Link from 'next/link';
import { cookies } from 'next/headers';
import AnnouncementManager from './AnnouncementManager';
import { getExamMetadataStore } from '@/lib/examAssignmentsStore';
import { getTeacherDisplayName, getOperatingAcademicYear } from '@/lib/schoolUtils';
import {
  buildElectiveCatalog,
  pickElectiveIdsWithDefaults,
  resolveElectiveSubjectIds,
} from '@/lib/electiveUtils';
import TeacherProfileHero, { TierStudentItem } from '@/components/teacher/TeacherProfileHero';
import QuickAccessCard from '@/components/shared/QuickAccessCard';
import SectionHeading from '@/components/shared/SectionHeading';
import { isTieringEligibleExam } from '@/lib/examUtils';

export const dynamic = 'force-dynamic';

export default async function TeacherDashboardPage() {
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
  const teacherEmail = payload.email || '';

  const supabase = await getSupabaseServerClient();

  // 1. TỐI ƯU TRUY VẤN SONG SONG BẰNG PROMISE.ALL
  const normalizedTeacherEmail = teacherEmail.trim().toLowerCase();
  const [
    profileRes,
    assignmentsRes,
    supportRequestsRes,
    announcementsRes,
    teacherAvatarLogRes,
    teacherNameLogsRes,
    studentSettingsLogsData,
    allStudentsData,
    allSubjectsRes
  ] = await Promise.all([
    supabase.from('profiles').select('role, email').eq('id', teacherId).maybeSingle(),
    supabase.from('teacher_classes').select('*, classes(*), subjects(*)').eq('teacher_id', teacherId),
    supabase.from('support_requests').select('*').order('created_at', { ascending: false }),
    supabase.from('announcements').select('*').or(`target_type.eq.all,target_type.eq.teachers,and(target_type.eq.individual,target_user_id.eq.${teacherId}),target_type.is.null`).order('created_at', { ascending: false }),
    supabase
      .from('audit_logs')
      .select('new_values, created_at')
      .eq('target_table', 'profiles')
      .eq('action', 'UPDATE_TEACHER_PROFILE_SETTINGS')
      .eq('target_id', teacherId)
      .order('created_at', { ascending: false })
      .limit(1),
    supabase
      .from('audit_logs')
      .select('target_id, new_values, old_values, created_at')
      .eq('target_table', 'profiles')
      .or(`target_id.eq.${teacherId}${normalizedTeacherEmail ? `,new_values->>email.eq.${normalizedTeacherEmail}` : ''}`)
      .order('created_at', { ascending: false })
      .limit(20),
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
    fetchAllRows(
      (from, to) =>
        supabase
          .from('student_details')
          .select('student_id, full_name, mshs, class_id, classes(id, name, group_type, academic_year)', { count: 'exact' })
          .order('student_id', { ascending: true })
          .range(from, to),
      1000,
      10000
    ),
    supabase.from('subjects').select('id, name, group_type').order('name')
  ]);

  const userRole = profileRes.data?.role || payload.role || 'teacher';
  const roleLabel =
    userRole === 'head_of_department'
      ? 'Trưởng bộ môn'
      : userRole === 'admin'
      ? 'Quản trị viên'
      : 'Giáo viên';
  const teacherNames = getTeacherDisplayName(
    { id: teacherId, email: teacherEmail },
    teacherNameLogsRes.data || []
  );
  const teacherFullName = teacherNames.fullName || (teacherEmail ? teacherEmail.split('@')[0].toUpperCase() : 'Giáo viên');
  const initialAvatarUrl: string | null =
    typeof teacherAvatarLogRes.data?.[0]?.new_values?.avatar_url === 'string' &&
    teacherAvatarLogRes.data[0].new_values.avatar_url.trim()
      ? teacherAvatarLogRes.data[0].new_values.avatar_url.trim()
      : null;

  const assignments = assignmentsRes.data || [];
  const announcements = (announcementsRes.data || []).filter((a: any) => a?.title !== META_STORE_TITLE);
  const allGradeStudents = allStudentsData || [];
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
  const academicYear = getOperatingAcademicYear(teacherClasses);

  // 2. Truy vấn học sinh & học liệu thuộc các lớp phụ trách (chỉ lấy các cột cần thiết để tránh phình RSC payload)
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
    getExamMetadataStore()
  ]);

  const students = studentsData || [];
  const studentIds = students.map((s: any) => s.student_id);
  const chapters = chaptersRes.data || [];
  const exams = examsRes.data || [];
  const allExams = allExamsRes.data || exams;
  const subjectExamIdSet = new Set(exams.map((e: any) => e.id));
  const subjectLessonIdSet = new Set(
    chapters.flatMap((c: any) => (c.lessons || []).map((l: any) => l.id))
  );

  // 3. Phân công giao bài & Kết quả học sinh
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
  let studyLogs: any[] = [];
  let rawAllStudyLogs: any[] = [];
  let allStudyProgress: any[] = [];
  let rawAllStudyProgress: any[] = [];

  if (studentIds.length > 0) {
    const [rawResultsData, recentProgRes, rawStudyLogsData, rawAllProgData] = await Promise.all([
      // Không select cột answers JSON để tránh vượt giới hạn 4.5MB RSC payload trên Vercel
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
      )
    ]);

    // Lọc kết quả làm bài thuộc đúng môn giáo viên dạy (dùng cho Hero & Phổ điểm môn dạy)
    const rawResults = rawResultsData || [];
    rawAllExamResults = rawResults;
    examResults = subjectIds.length > 0
      ? rawResults.filter((r: any) => {
          const joinedSubId = Array.isArray(r.exams) ? r.exams[0]?.subject_id : r.exams?.subject_id;
          return subjectExamIdSet.has(r.exam_id) || (joinedSubId && subjectIds.includes(joinedSubId));
        })
      : rawResults;

    rawAllStudyLogs = rawStudyLogsData || [];
    rawAllStudyProgress = rawAllProgData || [];

    studyLogs = rawAllStudyLogs.filter(
      (l: any) => subjectLessonIdSet.size === 0 || !l.lesson_id || subjectLessonIdSet.has(l.lesson_id)
    );
    allStudyProgress = rawAllStudyProgress.filter(
      (p: any) => subjectLessonIdSet.size === 0 || !p.lesson_id || subjectLessonIdSet.has(p.lesson_id)
    );

    recentProgressWithNames = (recentProgRes.data || []).map((prog: any) => {
      const student = students.find((s: any) => s.student_id === prog.student_id);
      const clsObj = Array.isArray(student?.classes) ? student.classes[0] : student?.classes;
      return {
        ...prog,
        student_name: student?.full_name || 'Học sinh',
        class_name: clsObj?.name || ''
      };
    });
  }

  // 4. TÍNH TOÁN LƯỢT HỌC, LƯỢT LÀM BÀI, HS CHỌN MÔN & PHÂN TẦNG 4 NHÓM THEO ĐỀ THI THỬ
  const totalStudySessionsCount = Math.max(studyLogs.length, allStudyProgress.length);
  const studiedStudentSet = new Set<string>([
    ...studyLogs.map((l: any) => l.student_id),
    ...allStudyProgress.map((p: any) => p.student_id)
  ]);
  const uniqueStudiedStudentsCount = studiedStudentSet.size;
  const totalStudySeconds = studyLogs.reduce((sum: number, l: any) => sum + (Number(l.duration_seconds) || 0), 0);
  const totalStudyHours = (totalStudySeconds / 3600).toFixed(1);

  // Xác định môn dạy có phải môn bắt buộc tốt nghiệp (Toán / Ngữ văn) không
  const isMandatoryGraduationSubject = assignedSubjects.some((name) => {
    const n = name.toLowerCase();
    return n.includes('toán') || n.includes('ngữ văn') || n === 'văn' || n.includes('văn học');
  });

  // Bản đồ lựa chọn 2 môn tự chọn tốt nghiệp của từng học sinh (lấy bản ghi mới nhất từ audit_logs, tự động ánh xạ GDKT & PL -> Giáo dục kinh tế & phát luật)
  const { electivePool, subjectById, aliasToCanonicalId } = buildElectiveCatalog(allSubjects);
  const canonicalTeacherSubjectIds = subjectIds.map((id) => aliasToCanonicalId.get(id) || id);

  const studentElectivesMap = new Map<string, string[]>();
  (studentSettingsLogsData || []).forEach((log: any) => {
    if (!log.target_id || studentElectivesMap.has(log.target_id)) return;
    const resolvedIds = resolveElectiveSubjectIds(log.new_values?.elective_subject_ids, subjectById);
    if (resolvedIds.length > 0) {
      studentElectivesMap.set(log.target_id, resolvedIds);
    }
  });
  [...students, ...allGradeStudents].forEach((st: any) => {
    if (!st?.student_id || studentElectivesMap.has(st.student_id)) return;
    const resolvedIds = resolveElectiveSubjectIds(st.graduation_subjects, subjectById);
    if (resolvedIds.length > 0) {
      studentElectivesMap.set(st.student_id, resolvedIds);
    }
  });

  const doesStudentChooseTeacherSubject = (st: any): { chosen: boolean; explicit: boolean } => {
    if (canonicalTeacherSubjectIds.length === 0) return { chosen: false, explicit: false };
    if (isMandatoryGraduationSubject) return { chosen: true, explicit: true };

    const explicitIds = studentElectivesMap.get(st.student_id);
    if (explicitIds && explicitIds.length > 0) {
      const matched = explicitIds.some((id) => canonicalTeacherSubjectIds.includes(id));
      return { chosen: matched, explicit: matched };
    }

    const clsObj = Array.isArray(st.classes) ? st.classes[0] : st.classes;
    const grp = clsObj?.group_type || 'T';
    const defaultIds = pickElectiveIdsWithDefaults([], electivePool, grp);
    return {
      chosen: defaultIds.some((id) => canonicalTeacherSubjectIds.includes(id)),
      explicit: false
    };
  };

  // Thống kê số HS chọn môn thầy cô dạy (trong các lớp phụ trách & toàn khối 12)
  const chosenClassStudents = students.filter((st: any) => doesStudentChooseTeacherSubject(st).chosen);
  const explicitClassCount = students.filter((st: any) => doesStudentChooseTeacherSubject(st).explicit).length;
  const gradeWideChoiceCount = allGradeStudents.filter((st: any) => doesStudentChooseTeacherSubject(st).chosen).length;
  const subjectChoiceStudentsCount = chosenClassStudents.length;

  // Chỉ tính đề Giữa kỳ, Cuối kỳ và Đề thi thử THPTQG (loại trừ VSAT, ĐGNL/TSA, KT thường xuyên, luyện theo chủ đề)
  const examById = new Map<string, any>(exams.map((e: any) => [e.id, e]));
  const mockExamResults = examResults.filter((r: any) => {
    const joinedExam = Array.isArray(r.exams) ? r.exams[0] : r.exams;
    return isTieringEligibleExam(joinedExam || examById.get(r.exam_id));
  });

  const hasMockData = mockExamResults.length > 0;
  const resultsForTiering = mockExamResults;
  const tierBasisLabel = hasMockData
    ? 'Phân tầng theo ĐTB Giữa kỳ, Cuối kỳ & Thi thử'
    : 'Chưa có lượt làm đề Giữa kỳ, Cuối kỳ & Thi thử';

  const mockScoresList = resultsForTiering.map((r: any) => Number(r.score || 0));
  const mockAverageScore =
    mockScoresList.length > 0
      ? (mockScoresList.reduce((a: number, b: number) => a + b, 0) / mockScoresList.length).toFixed(1)
      : '—';

  // Phân tầng 4 nhóm học sinh (trên tập HS chọn phân ban/môn thầy cô dạy; nếu = 0 thì lấy toàn bộ HS lớp dạy)
  const cohortForTiering = chosenClassStudents.length > 0 ? chosenClassStudents : students;
  const tierStudents: TierStudentItem[] = cohortForTiering.map((st: any) => {
    const stResults = resultsForTiering.filter((r: any) => r.student_id === st.student_id);
    const attempts = stResults.length;
    const avg =
      attempts > 0
        ? Number((stResults.reduce((s: number, r: any) => s + (Number(r.score) || 0), 0) / attempts).toFixed(2))
        : null;

    let tier: TierStudentItem['tier'] = 'untested';
    if (avg !== null) {
      if (avg >= 8.0) tier = 'tier1';
      else if (avg >= 6.5) tier = 'tier2';
      else if (avg >= 5.0) tier = 'tier3';
      else tier = 'tier4';
    }

    const clsObj = Array.isArray(st.classes) ? st.classes[0] : st.classes;
    return {
      studentId: st.student_id,
      fullName: st.full_name || 'Học sinh',
      mshs: st.mshs || 'N/A',
      className: clsObj?.name || '—',
      mockAttempts: attempts,
      avgScore: avg,
      tier
    };
  });

  tierStudents.sort((a, b) => (b.avgScore ?? -1) - (a.avgScore ?? -1));

  const tier1Count = tierStudents.filter((s) => s.tier === 'tier1').length;
  const tier2Count = tierStudents.filter((s) => s.tier === 'tier2').length;
  const tier3Count = tierStudents.filter((s) => s.tier === 'tier3').length;
  const tier4Count = tierStudents.filter((s) => s.tier === 'tier4').length;
  const untestedCount = tierStudents.filter((s) => s.tier === 'untested').length;

  // 5. TÍNH TOÁN DỮ LIỆU THỰC TẾ TEACHING OVERVIEW & ANALYTICS
  const totalClassesCount = classIds.length;
  const totalStudentsCount = students.length;
  const totalExamsCreated = exams.length;
  const totalAssignedCount = allAssignments.length;
  const completedSubmissionsCount = examResults.length;
  const totalExpectedSubmissions = totalAssignedCount * (totalStudentsCount || 1);
  const pendingSubmissionsCount = Math.max(0, totalExpectedSubmissions - completedSubmissionsCount);

  // Điểm số & Phổ điểm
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
    weak: scores.filter((s: number) => s < 5.0).length
  };

  const totalScoresCount = scores.length || 1;
  const distPercent = {
    excellent: Math.round((distribution.excellent / totalScoresCount) * 100),
    good: Math.round((distribution.good / totalScoresCount) * 100),
    fair: Math.round((distribution.fair / totalScoresCount) * 100),
    average: Math.round((distribution.average / totalScoresCount) * 100),
    weak: Math.round((distribution.weak / totalScoresCount) * 100)
  };

  return (
    <div className="space-y-6 w-full animate-fade-in font-body">
      
      {/* ==================================================== */}
      {/* 1. HỒ SƠ GIÁO VIÊN & PHÂN TẦNG 4 NHÓM HỌC SINH (THEO MÔ HÌNH HỌC SINH) */}
      {/* ==================================================== */}
      <TeacherProfileHero
        teacherId={teacherId}
        teacherFullName={teacherFullName}
        roleLabel={roleLabel}
        assignedSubjects={assignedSubjects}
        assignedClasses={assignedClasses}
        academicYear={academicYear}
        totalClassesCount={totalClassesCount}
        totalStudentsCount={totalStudentsCount}
        initialAvatarUrl={initialAvatarUrl}
        totalStudySessionsCount={totalStudySessionsCount}
        uniqueStudiedStudentsCount={uniqueStudiedStudentsCount}
        totalStudyHours={totalStudyHours}
        totalExamAttemptsCount={completedSubmissionsCount}
        mockExamAttemptsCount={mockExamResults.length}
        mockAverageScore={mockAverageScore}
        subjectChoiceStudentsCount={subjectChoiceStudentsCount}
        gradeWideChoiceCount={gradeWideChoiceCount}
        explicitRegisteredCount={explicitClassCount}
        isMandatoryGraduationSubject={isMandatoryGraduationSubject}
        tierBasisLabel={tierBasisLabel}
        tier1Count={tier1Count}
        tier2Count={tier2Count}
        tier3Count={tier3Count}
        tier4Count={tier4Count}
        untestedCount={untestedCount}
        tierStudents={tierStudents}
      />

      {/* ==================================================== */}
      {/* 2. THƯ MỤC NGHIỆP VỤ GIÁO VIÊN (NHẤP VÀO MỞ TRANG CON) */}
      {/* ==================================================== */}
      <div className="space-y-3">
        <SectionHeading
          badge="Nghiệp Vụ Giảng Dạy"
          badgeIcon={<Sparkles className="w-3.5 h-3.5 text-[#1746D1]" />}
          title="Không Gian Quản Lý"
          subtitle="Chọn thư mục để mở trang chức năng riêng biệt."
        />
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
          <QuickAccessCard
            title="Học Sinh & Lớp Học"
            desc="Danh sách lớp phụ trách, sổ điểm & tiến độ"
            icon={<Users className="h-5 w-5" />}
            href="/dashboard/teacher/students"
            badge={`${totalStudentsCount} HS`}
            accent="blue"
          />
          <QuickAccessCard
            title="Đề Thi & Câu Hỏi"
            desc="Biên soạn đề, giao bài & copy link gửi HS"
            icon={<ClipboardList className="h-5 w-5" />}
            href="/dashboard/teacher/exams"
            badge={`${totalExamsCreated} đề`}
            accent="green"
          />
          <QuickAccessCard
            title="Học Liệu Giảng Dạy"
            desc="Chương, bài học, video & tài liệu số"
            icon={<BookOpen className="h-5 w-5" />}
            href="/dashboard/teacher/materials"
            badge={`${chapters.length} chương`}
            accent="electric"
          />
          <QuickAccessCard
            title="Xếp Hạng & Bảng Vàng"
            desc="Bảng vàng vinh danh & xuất Excel điểm"
            icon={<Award className="h-5 w-5" />}
            href="/dashboard/teacher/leaderboard"
            badge="Vinh danh"
            accent="orange"
          />
          <QuickAccessCard
            title="Thống Kê & Phổ Điểm"
            desc="Phổ điểm theo lớp, thông báo & môn tự chọn"
            icon={<BarChart3 className="h-5 w-5" />}
            href="/dashboard/teacher/analytics"
            badge={`TB ${averageScore}đ`}
            accent="navy"
          />
          <QuickAccessCard
            title="Hỏi Đáp Học Sinh"
            desc="Tiếp nhận & giải đáp thắc mắc bài giảng"
            icon={<MessageSquare className="h-5 w-5" />}
            href="/dashboard/teacher/support"
            badge="Hỗ trợ"
            accent="cyan"
          />
        </div>
      </div>

    </div>
  );
}
