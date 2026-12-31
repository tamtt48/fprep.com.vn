import { getSupabaseServerClient, verifySessionToken } from '@/lib/supabase';
import { META_STORE_TITLE } from '@/lib/examAssignmentsStore';
import { 
  Clock, ChevronRight, GraduationCap, Award,
  Bell, FileText, Calendar, CheckCircle2, BookOpen,
  MessageSquare, PlayCircle, Zap, Flame, Trophy,
  TrendingUp, ArrowRight, Users, Sparkles, Target,
  ArrowUpRight, BarChart3, CheckSquare, Layers
} from 'lucide-react';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import AnnouncementManager from '../teacher/AnnouncementManager';
import SubjectIcon from '@/components/student/SubjectIcon';
import StudentProfileHero, { StudentSubjectExamStat } from '@/components/student/StudentProfileHero';
import GamificationHub from '@/components/student/GamificationHub';
import StudentHomeLeaderboard from '@/components/student/StudentHomeLeaderboard';
import LearningPlanSection from '@/components/student/LearningPlanSection';
import StatCard from '@/components/shared/StatCard';
import SectionHeading from '@/components/shared/SectionHeading';
import QuickAccessCard from '@/components/shared/QuickAccessCard';
import { calculateGamification } from '@/lib/gamification';
import { getSubjectColorTheme, filterSubjectsForStudentClass } from '@/lib/schoolUtils';
import { sortSubjectsForStudent } from '@/lib/electiveUtils';

export const dynamic = 'force-dynamic';

export default async function StudentDashboardPage() {
  // 1. Xác thực học sinh & Lấy thông tin tài khoản đăng nhập
  const cookieStore = await cookies();
  const token = cookieStore.get('supabase-jwt')?.value || '';
  if (!token) {
    redirect('/');
  }

  const payload = verifySessionToken(token);
  if (!payload || !payload.sub) {
    redirect('/');
  }

  const studentId = payload.sub || '';
  const studentEmail = payload.email || '';
  const userRole = payload.role || 'student';

  const supabase = await getSupabaseServerClient();

  // 2. Lấy thông tin học sinh từ student_details theo student_id
  let studentDetail: any = null;

  if (studentId) {
    const { data: detailData } = await supabase
      .from('student_details')
      .select('*, classes(*)')
      .eq('student_id', studentId)
      .maybeSingle();

    studentDetail = detailData;
  }

  // Nếu chưa tìm thấy (ví dụ tài khoản tạo bởi Admin chưa đồng bộ UID), tra cứu nhanh theo email
  if (!studentDetail && studentEmail) {
    const { data: profileByEmail } = await supabase
      .from('profiles')
      .select('id')
      .eq('email', studentEmail.trim().toLowerCase())
      .maybeSingle();

    if (profileByEmail) {
      const { data: detailByProfile } = await supabase
        .from('student_details')
        .select('*, classes(*)')
        .eq('student_id', profileByEmail.id)
        .maybeSingle();

      if (detailByProfile) {
        studentDetail = detailByProfile;
      }
    }
  }

  const actualStudentId = studentDetail?.student_id || studentId || crypto.randomUUID();
  const studentName = studentDetail?.full_name || (studentEmail ? studentEmail.split('@')[0] : 'Học sinh');
  const studentMshs = studentDetail?.mshs || (studentEmail ? studentEmail.split('@')[0].toUpperCase() : 'Chưa cập nhật');
  const className = studentDetail?.classes?.name || 'Chưa xếp lớp';
  const groupType = studentDetail?.classes?.group_type || 'T';
  const academicYear = studentDetail?.classes?.academic_year || '2024-2027';

  // 3. TỐI ƯU HÓA TRUY VẤN SONG SONG BẰNG PROMISE.ALL
  const [
    progressRes,
    logsRes,
    lastAccessedRes,
    announcementsRes,
    recentProgressRes,
    examResultsRes,
    allDetailsRes,
    allProgressRes,
    allExamResultsRes,
    subjectsRes,
    chaptersRes,
    examsRes,
    profileSettingsRes
  ] = await Promise.all([
    // Tiến độ của học sinh
    supabase.from('study_progress').select('lesson_id, completed, last_accessed_at, completed_at').eq('student_id', studentId || crypto.randomUUID()),
    // Thời gian học
    supabase.from('study_logs').select('duration_seconds').eq('student_id', studentId || crypto.randomUUID()),
    // Bài học dang dở gần nhất (chỉ lấy metadata bài học, bỏ trường nội dung nặng)
    supabase.from('study_progress').select('id, lesson_id, completed, last_accessed_at, lessons(id, title, chapters(id, subject_id, subjects(name)))').eq('student_id', studentId || crypto.randomUUID()).order('last_accessed_at', { ascending: false }).limit(1).maybeSingle(),
    // Thông báo
    supabase.from('announcements').select('id, title, content, image_url, date, sender, target_type, target_user_id, created_at').or(`target_type.eq.all,and(target_type.eq.individual,target_user_id.eq.${studentId}),target_type.is.null`).order('created_at', { ascending: false }),
    // Hoạt động gần đây (chỉ lấy metadata bài học, bỏ trường nội dung nặng)
    supabase.from('study_progress').select('id, lesson_id, completed, completed_at, lessons(id, title, chapters(id, subject_id, subjects(name)))').eq('student_id', studentId || crypto.randomUUID()).eq('completed', true).order('completed_at', { ascending: false }).limit(4),
    // Đề thi đã làm (bỏ cột JSON answers nặng)
    supabase
      .from('exam_results')
      .select('id, exam_id, student_id, score, correct_answers, total_questions, time_spent_seconds, created_at, exams(id, subject_id, title)')
      .or(`student_id.eq.${actualStudentId},student_id.eq.${studentId || actualStudentId}`),
    // Bảng vàng: Học sinh
    supabase.from('student_details').select('student_id, full_name, mshs, class_id, classes(id, name)'),
    // Bảng vàng: Tiến độ tất cả
    supabase.from('study_progress').select('student_id, completed').eq('completed', true),
    // Bảng vàng: Điểm thi tất cả
    supabase.from('exam_results').select('id, student_id, exam_id, score, correct_answers, total_questions, time_spent_seconds, created_at, exams(id, title, subject_id, exam_type)').order('created_at', { ascending: false }),
    // Toàn bộ môn học (dùng chung — đã bỏ truy vấn subjects trùng lặp thứ 2)
    supabase.from('subjects').select('id, name, group_type').order('name'),
    // Danh sách chương & bài học
    supabase.from('chapters').select('id, subject_id, lessons(id)').order('order_index', { ascending: true }),
    // Danh sách đề thi
    supabase.from('exams').select('id, subject_id'),
    // Thiết lập ảnh đại diện & 2 môn thi tốt nghiệp tự chọn của học sinh
    supabase
      .from('audit_logs')
      .select('new_values, created_at')
      .eq('target_table', 'student_details')
      .eq('action', 'UPDATE_STUDENT_PROFILE_SETTINGS')
      .or(`target_id.eq.${actualStudentId},target_id.eq.${studentId || actualStudentId}`)
      .order('created_at', { ascending: false })
      .limit(1)
  ]);

  const progress = progressRes.data || [];
  const logs = logsRes.data || [];
  const lastAccessed = lastAccessedRes.data;
  const announcements = (announcementsRes.data || []).filter((a: any) => a?.title !== META_STORE_TITLE);
  const recentProgress = recentProgressRes.data || [];
  const examResults = examResultsRes.data || [];
  const rawSubjects = subjectsRes.data || [];
  const chapters = chaptersRes.data || [];
  const exams = examsRes.data || [];
  const allSubjects = rawSubjects;
  const filteredSubjects = filterSubjectsForStudentClass(allSubjects, className, groupType);

  // Ảnh đại diện & 2 môn tự chọn đã lưu của học sinh
  const savedProfileSettings = profileSettingsRes.data?.[0]?.new_values || {};
  const initialAvatarUrl: string | null =
    (typeof savedProfileSettings.avatar_url === 'string' && savedProfileSettings.avatar_url.trim())
      ? savedProfileSettings.avatar_url.trim()
      : (typeof studentDetail?.avatar_url === 'string' && studentDetail.avatar_url.trim() ? studentDetail.avatar_url.trim() : null);
  const initialElectiveIds: string[] = Array.isArray(savedProfileSettings.elective_subject_ids)
    ? savedProfileSettings.elective_subject_ids.filter((id: any) => typeof id === 'string' && id.trim() !== '').slice(0, 2)
    : (Array.isArray(studentDetail?.graduation_subjects) ? studentDetail.graduation_subjects.slice(0, 2) : []);

  const subjects = sortSubjectsForStudent(filteredSubjects, initialElectiveIds, groupType);

  // Tính số lần giải đề & điểm trung bình theo từng môn học của học sinh
  const examToSubjectMap = new Map<string, string>();
  exams.forEach((ex: any) => {
    if (ex.id && ex.subject_id) {
      examToSubjectMap.set(ex.id, ex.subject_id);
    }
  });

  const subjectScoresAccumulator: Record<string, { attempts: number; totalScore: number }> = {};
  examResults.forEach((res: any) => {
    const joinedExam = Array.isArray(res.exams) ? res.exams[0] : res.exams;
    const subId = joinedExam?.subject_id || examToSubjectMap.get(res.exam_id);
    if (!subId) return;
    if (!subjectScoresAccumulator[subId]) {
      subjectScoresAccumulator[subId] = { attempts: 0, totalScore: 0 };
    }
    subjectScoresAccumulator[subId].attempts += 1;
    subjectScoresAccumulator[subId].totalScore += Number(res.score) || 0;
  });

  const subjectStatsMap: Record<string, StudentSubjectExamStat> = {};
  Object.entries(subjectScoresAccumulator).forEach(([subId, acc]) => {
    subjectStatsMap[subId] = {
      subjectId: subId,
      attempts: acc.attempts,
      avgScore: acc.attempts > 0 ? Number((acc.totalScore / acc.attempts).toFixed(2)) : null
    };
  });

  const totalStudySeconds = logs.reduce((acc: number, curr: any) => acc + (curr.duration_seconds || 0), 0);
  const totalStudyMinutes = Math.round(totalStudySeconds / 60);
  const totalStudyHours = (totalStudyMinutes / 60).toFixed(1);
  const completedLessonsCount = progress.filter((p: any) => p.completed).length;
  const completedExamsCount = new Set(examResults.map((r: any) => r.exam_id)).size;

  // Điểm trung bình của học sinh
  const myScores = examResults.map((r: any) => Number(r.score) || 0);
  const myAvgScore = myScores.length > 0 
    ? (myScores.reduce((a: number, b: number) => a + b, 0) / myScores.length).toFixed(1)
    : '---';

  // Cấp độ, Kinh nghiệm & Thành tựu thực tế từ Gamification Engine
  const gamification = calculateGamification(progress, logs, examResults);
  const level = gamification.level;
  const levelTitle = gamification.levelTitle;
  const xp = gamification.totalXp;
  const nextLevelProgress = gamification.progressPercent;

  // Tính toán số liệu từng môn học
  const subjectsWithStats = subjects.map((sub: any) => {
    const subChapters = chapters.filter((chap: any) => chap.subject_id === sub.id);
    const subLessonIds: string[] = subChapters.reduce((acc: string[], chap: any) => {
      const ids = (chap.lessons || []).map((les: any) => les.id);
      return [...acc, ...ids];
    }, []);

    const totalLessons = subLessonIds.length;
    const completedInSubject = subLessonIds.filter(id => 
      progress.some((p: any) => p.lesson_id === id && p.completed)
    ).length;

    const percent = totalLessons > 0 ? Math.round((completedInSubject / totalLessons) * 100) : 0;
    const subExamsCount = exams.filter((e: any) => e.subject_id === sub.id).length;
    const theme = getSubjectColorTheme(sub.name);

    return {
      ...sub,
      totalChapters: subChapters.length,
      totalLessons,
      completedLessons: completedInSubject,
      percent,
      totalExams: subExamsCount,
      theme
    };
  });

  // Tính toán bảng xếp hạng
  let leaderboard: any[] = [];
  const allDetails = allDetailsRes.data;
  const allProgress = allProgressRes.data;
  const allExamResults = allExamResultsRes.data;

  if (allDetails && allDetails.length > 0) {
    leaderboard = allDetails.map((s: any) => {
      const completedCount = allProgress?.filter((p: any) => p.student_id === s.student_id).length || 0;
      const studentScores = allExamResults?.filter((e: any) => e.student_id === s.student_id).map((e: any) => Number(e.score)) || [];
      const avgScore = studentScores.length > 0
        ? Math.round((studentScores.reduce((a: number, b: number) => a + b, 0) / studentScores.length) * 10) / 10
        : 0;

      return {
        name: s.full_name,
        mshs: s.mshs,
        completedCount,
        avgScore,
        totalScore: completedCount * 10 + avgScore * 5
      };
    })
    .sort((a: any, b: any) => {
      if (b.completedCount !== a.completedCount) {
        return b.completedCount - a.completedCount;
      }
      return b.avgScore - a.avgScore;
    })
    .slice(0, 5);
  }

  const hour = new Date().getHours();
  const greetingText = hour < 12 ? 'Chào buổi sáng' : hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';

  return (
    <div className="space-y-5 sm:space-y-6 w-full animate-fade-in pb-10" suppressHydrationWarning>
      
      {/* =========================================================================
          1. HỒ SƠ HỌC SINH & 4 MÔN THI TỐT NGHIỆP (ẢNH ĐẠI DIỆN + CẤP ĐỘ + XP + 4 MÔN TN)
          ========================================================================= */}
      <StudentProfileHero
        studentId={actualStudentId}
        studentName={studentName}
        studentMshs={studentMshs}
        className={className}
        groupType={groupType}
        academicYear={academicYear}
        level={level}
        levelTitle={levelTitle}
        xp={xp}
        nextLevelProgress={nextLevelProgress}
        streakDays={gamification.streakDays}
        initialTargetScore={typeof savedProfileSettings.target_score === 'string' ? savedProfileSettings.target_score : ''}
        initialTargetMajor={typeof savedProfileSettings.target_major === 'string' ? savedProfileSettings.target_major : ''}
        initialTargetUniversity={typeof savedProfileSettings.target_university === 'string' ? savedProfileSettings.target_university : ''}
        allSubjects={allSubjects}
        subjectStatsMap={subjectStatsMap}
        initialAvatarUrl={initialAvatarUrl}
        initialElectiveIds={initialElectiveIds}
      />

      {/* =========================================================================
          2. THƯ MỤC CHỨC NĂNG CHÍNH (NHẤP VÀO MỞ TRANG CON)
          ========================================================================= */}
      <div className="space-y-3">
        <SectionHeading
          badge="Danh Mục Học Tập"
          badgeIcon={<Sparkles className="w-3.5 h-3.5 text-[#1746D1]" />}
          title="Không Gian Của Bạn"
          subtitle="Chọn thư mục để mở trang chức năng tương ứng."
        />
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
          <QuickAccessCard
            title="Học Liệu Số"
            desc="Lý thuyết & Video bài giảng chi tiết"
            icon={<BookOpen className="h-5 w-5" />}
            href="/dashboard/student/subjects"
            badge="Khối 12"
            accent="blue"
          />
          <QuickAccessCard
            title="Luyện Đề 2027"
            desc="Kho đề thi trắc nghiệm theo chuẩn mới"
            icon={<Target className="h-5 w-5" />}
            href="/dashboard/student/exams"
            badge="Đề mới"
            accent="green"
          />
          <QuickAccessCard
            title="Bảng Vàng Vinh Danh"
            desc="Xếp hạng Top tuần & tháng toàn khối"
            icon={<Trophy className="h-5 w-5" />}
            href="/dashboard/student/leaderboard"
            badge="Xếp hạng"
            accent="orange"
          />
          <QuickAccessCard
            title="Lớp Học Của Tôi"
            desc="Danh sách thành viên & Giáo viên bộ môn"
            icon={<Users className="h-5 w-5" />}
            href="/dashboard/student/classroom"
            badge={className}
            accent="electric"
          />
          <QuickAccessCard
            title="Tiến Độ & Kế Hoạch"
            desc="Thống kê bài học, giờ tự học & ĐTB"
            icon={<BarChart3 className="h-5 w-5" />}
            href="/dashboard/student/progress"
            badge={`${completedLessonsCount} bài`}
            accent="navy"
          />
          <QuickAccessCard
            title="Hỏi Đáp Trực Tiếp"
            desc="Gửi câu hỏi thắc mắc cho Thầy/Cô"
            icon={<MessageSquare className="h-5 w-5" />}
            href="/dashboard/student/support"
            badge="Hỗ trợ"
            accent="cyan"
          />
        </div>
      </div>
    </div>
  );
}
