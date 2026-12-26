import { getSupabaseServerClient, verifySessionToken } from '@/lib/supabase';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Clock, Award, BarChart3, Sparkles } from 'lucide-react';
import StatCard from '@/components/shared/StatCard';
import LearningPlanSection, { FocusSubjectEffort, PersonalPlanItem } from '@/components/student/LearningPlanSection';
import SubjectIcon from '@/components/student/SubjectIcon';
import { filterSubjectsForStudentClass, getSubjectColorTheme } from '@/lib/schoolUtils';
import {
  buildElectiveCatalog,
  isMathSubjectName,
  pickElectiveIdsWithDefaults,
  resolveElectiveSubjectIds,
  sortSubjectsForStudent,
} from '@/lib/electiveUtils';

export const dynamic = 'force-dynamic';

export default async function StudentProgressPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get('supabase-jwt')?.value || '';
  if (!token) redirect('/');

  const payload = verifySessionToken(token);
  if (!payload || !payload.sub) redirect('/');

  const studentId = payload.sub;
  const supabase = await getSupabaseServerClient();

  const [
    studentDetailRes,
    progressRes,
    logsRes,
    examResultsRes,
    allSubjectsRes,
    chaptersRes,
    examsRes,
    profileSettingsRes,
    learningPlanRes,
    recentProgressRes,
  ] = await Promise.all([
    supabase
      .from('student_details')
      .select('student_id, full_name, mshs, class_id, graduation_subjects, classes(id, name, group_type, academic_year)')
      .eq('student_id', studentId)
      .maybeSingle(),
    supabase
      .from('study_progress')
      .select('id, lesson_id, completed, last_accessed_at, lessons(id, title, chapters(subjects(name)))')
      .eq('student_id', studentId),
    supabase
      .from('study_logs')
      .select('id, lesson_id, duration_seconds, created_at')
      .eq('student_id', studentId),
    supabase
      .from('exam_results')
      .select('id, exam_id, score, created_at')
      .eq('student_id', studentId),
    supabase.from('subjects').select('id, name, group_type').order('name'),
    supabase.from('chapters').select('id, subject_id, title, lessons(id, title)'),
    supabase.from('exams').select('id, title, subject_id, duration_minutes, exam_type'),
    supabase
      .from('audit_logs')
      .select('new_values, created_at')
      .eq('target_table', 'student_details')
      .eq('action', 'UPDATE_STUDENT_PROFILE_SETTINGS')
      .eq('target_id', studentId)
      .order('created_at', { ascending: false })
      .limit(1),
    supabase
      .from('audit_logs')
      .select('new_values, created_at')
      .eq('target_table', 'student_details')
      .eq('action', 'UPDATE_STUDENT_LEARNING_PLAN')
      .eq('target_id', studentId)
      .order('created_at', { ascending: false })
      .limit(1),
    supabase
      .from('study_progress')
      .select('id, lesson_id, last_accessed_at, lessons(id, title, chapters(subjects(name)))')
      .eq('student_id', studentId)
      .eq('completed', true)
      .order('last_accessed_at', { ascending: false })
      .limit(6),
  ]);

  const studentDetail = studentDetailRes.data;
  const clsObj = Array.isArray(studentDetail?.classes) ? studentDetail.classes[0] : studentDetail?.classes;
  const className = clsObj?.name || 'Khối 12';
  const groupType = clsObj?.group_type || 'T';

  const progress = progressRes.data || [];
  const logs = logsRes.data || [];
  const examResults = examResultsRes.data || [];
  const allSubjects = allSubjectsRes.data || [];
  const chapters = chaptersRes.data || [];
  const exams = examsRes.data || [];
  const recentProgress = recentProgressRes.data || [];

  const savedProfileSettings = profileSettingsRes.data?.[0]?.new_values || {};
  const rawElectiveIds: string[] = Array.isArray(savedProfileSettings.elective_subject_ids)
    ? savedProfileSettings.elective_subject_ids.filter((id: any) => typeof id === 'string' && id.trim() !== '').slice(0, 2)
    : (Array.isArray(studentDetail?.graduation_subjects) ? studentDetail.graduation_subjects.slice(0, 2) : []);

  const filteredSubjects = filterSubjectsForStudentClass(allSubjects, className, groupType);
  const subjects = sortSubjectsForStudent(filteredSubjects, rawElectiveIds, groupType);

  // Xác định 3 môn trọng tâm: Toán + 2 môn tự chọn
  const { electivePool, subjectById } = buildElectiveCatalog(filteredSubjects.length > 0 ? filteredSubjects : allSubjects);
  const resolvedElectives = resolveElectiveSubjectIds(rawElectiveIds, subjectById);
  const hasCustomElectives = resolvedElectives.length === 2;
  const topElectiveIds = pickElectiveIdsWithDefaults(resolvedElectives, electivePool, groupType);

  const mathSubject =
    subjects.find((s: any) => isMathSubjectName(s.name)) ||
    allSubjects.find((s: any) => isMathSubjectName(s.name)) ||
    null;

  // Bản đồ lesson_id -> subject_id và exam_id -> subject_id
  const lessonToSubjectId = new Map<string, string>();
  const totalLessonsBySubject = new Map<string, number>();
  for (const ch of chapters) {
    const subId = String(ch.subject_id || '');
    if (!subId) continue;
    const chLessons = Array.isArray(ch.lessons) ? ch.lessons : [];
    totalLessonsBySubject.set(subId, (totalLessonsBySubject.get(subId) || 0) + chLessons.length);
    for (const l of chLessons) {
      if (l?.id) lessonToSubjectId.set(String(l.id), subId);
    }
  }

  const completedLessonsBySubject = new Map<string, number>();
  for (const p of progress) {
    if (!p?.completed || !p?.lesson_id) continue;
    const subId = lessonToSubjectId.get(String(p.lesson_id));
    if (subId) {
      completedLessonsBySubject.set(subId, (completedLessonsBySubject.get(subId) || 0) + 1);
    }
  }

  const studySecondsBySubject = new Map<string, number>();
  for (const l of logs) {
    const subId = l?.lesson_id ? lessonToSubjectId.get(String(l.lesson_id)) : undefined;
    if (subId) {
      studySecondsBySubject.set(subId, (studySecondsBySubject.get(subId) || 0) + (Number(l.duration_seconds) || 0));
    }
  }

  const examToSubjectId = new Map<string, string>();
  const totalExamsBySubject = new Map<string, number>();
  for (const ex of exams) {
    const subId = String(ex.subject_id || '');
    if (!subId) continue;
    examToSubjectId.set(String(ex.id), subId);
    totalExamsBySubject.set(subId, (totalExamsBySubject.get(subId) || 0) + 1);
  }

  const examIdsDoneBySubject = new Map<string, Set<string>>();
  const examScoresBySubject = new Map<string, number[]>();
  for (const r of examResults) {
    const subId = r?.exam_id ? examToSubjectId.get(String(r.exam_id)) : undefined;
    if (!subId) continue;
    const set = examIdsDoneBySubject.get(subId) || new Set<string>();
    set.add(String(r.exam_id));
    examIdsDoneBySubject.set(subId, set);

    const scores = examScoresBySubject.get(subId) || [];
    scores.push(Number(r.score) || 0);
    examScoresBySubject.set(subId, scores);
  }

  const buildEffortEntry = (sub: { id: string; name: string }, roleLabel: string): FocusSubjectEffort => {
    const id = String(sub.id);
    const scores = examScoresBySubject.get(id) || [];
    const avgScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
    return {
      id,
      name: String(sub.name || ''),
      roleLabel,
      isPlaceholder: id.startsWith('__'),
      completedLessons: completedLessonsBySubject.get(id) || 0,
      totalLessons: totalLessonsBySubject.get(id) || 0,
      studyMinutes: Math.round((studySecondsBySubject.get(id) || 0) / 60),
      examsDone: examIdsDoneBySubject.get(id)?.size || 0,
      totalExams: totalExamsBySubject.get(id) || 0,
      avgScore,
    };
  };

  const focusSubjects: FocusSubjectEffort[] = [];
  if (mathSubject) {
    focusSubjects.push(buildEffortEntry({ id: String(mathSubject.id), name: mathSubject.name }, 'Môn bắt buộc'));
  }
  topElectiveIds.slice(0, 2).forEach((electiveId, idx) => {
    const found =
      electivePool.find(e => e.id === electiveId) ||
      subjects.find((s: any) => String(s.id) === electiveId) ||
      allSubjects.find((s: any) => String(s.id) === electiveId);
    if (found) {
      focusSubjects.push(buildEffortEntry({ id: String(found.id), name: found.name }, `Tự chọn ${idx + 1}`));
    }
  });

  const savedPlanPayload = learningPlanRes.data?.[0]?.new_values;
  const initialPlanItems: PersonalPlanItem[] =
    savedPlanPayload && typeof savedPlanPayload === 'object' && Array.isArray(savedPlanPayload.items)
      ? savedPlanPayload.items
      : [];

  const totalStudySeconds = logs.reduce((acc: number, curr: any) => acc + (curr.duration_seconds || 0), 0);
  const totalStudyMinutes = Math.round(totalStudySeconds / 60);
  const totalStudyHours = (totalStudyMinutes / 60).toFixed(1);
  const completedLessonsCount = progress.filter((p: any) => p.completed).length;
  const completedExamsCount = new Set(examResults.map((r: any) => r.exam_id)).size;
  const myScores = examResults.map((r: any) => Number(r.score) || 0);
  const myAvgScore = myScores.length > 0
    ? (myScores.reduce((a: number, b: number) => a + b, 0) / myScores.length).toFixed(1)
    : '---';

  const lastAccessed = progress
    .filter((p: any) => p.last_accessed_at)
    .sort((a: any, b: any) => new Date(b.last_accessed_at).getTime() - new Date(a.last_accessed_at).getTime())[0] || null;

  return (
    <div className="space-y-5 w-full animate-fade-in pb-10">
      <div className="relative overflow-hidden rounded-xl bg-white dark:bg-[#0B1B55]/90 border border-[#E2E8F0] dark:border-[#1B317A] shadow-[0_2px_10px_-3px_rgba(15,23,42,0.07)]">
        <div className="h-[3px] w-full bg-gradient-to-r from-[#3730A3] to-[#6366F1]" />
        <div className="px-5 py-4 sm:px-6 sm:py-5 flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#3730A3] to-[#6366F1] text-white shadow-[0_6px_14px_-4px_rgba(79,70,229,0.5)] flex items-center justify-center shrink-0">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <Link
              href="/dashboard/student"
              className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#4338CA] dark:text-indigo-300 hover:underline"
            >
              <ArrowLeft className="h-3 w-3" /> Quay lại Trang chủ
            </Link>
            <h1 className="text-lg sm:text-xl font-extrabold font-heading text-[#0B1B55] dark:text-white tracking-tight m-0">
              Tiến Độ &amp; Kế Hoạch Học Tập
            </h1>
            <p className="text-xs sm:text-[13px] text-[#475569] dark:text-slate-300 m-0 mt-0.5">
              Cá nhân hoá lộ trình tự học, tự xác nhận hoàn thành và theo dõi nỗ lực ở môn Toán cùng 2 môn tự chọn.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <StatCard
          label="Bài hoàn thành"
          value={completedLessonsCount}
          unit="bài"
          subtitle="Tiến độ lý thuyết & bài tập"
          icon={<CheckCircle2 className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          label="Thời gian tự học"
          value={totalStudyMinutes}
          unit="phút"
          subtitle={`Tương đương ${totalStudyHours} giờ học`}
          icon={<Clock className="h-5 w-5" />}
          accent="green"
        />
        <StatCard
          label="Đề thi đã làm"
          value={completedExamsCount}
          unit="đề"
          subtitle="Các lượt làm bài kiểm tra"
          icon={<Award className="h-5 w-5" />}
          accent="orange"
        />
        <StatCard
          label="Điểm trung bình"
          value={myAvgScore}
          unit={myScores.length > 0 ? '/ 10đ' : ''}
          subtitle="Khảo thí & Luyện tập"
          icon={<BarChart3 className="h-5 w-5" />}
          accent="cyan"
        />
      </div>

      <LearningPlanSection
        lastAccessedLesson={lastAccessed}
        subjects={subjects}
        chapters={chapters}
        progress={progress}
        exams={exams}
        examResults={examResults}
        focusSubjects={focusSubjects}
        initialPlanItems={initialPlanItems}
        hasCustomElectives={hasCustomElectives}
      />

      <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
        <h3 className="font-black text-base font-heading flex items-center gap-2 border-b border-border pb-3 m-0 text-foreground">
          <CheckCircle2 className="h-5 w-5 text-emerald-500" /> Hoạt Động Gần Đây
        </h3>

        {recentProgress.length === 0 ? (
          <p className="text-xs text-muted-foreground italic m-0">Chưa có bài học nào được hoàn thành gần đây.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {recentProgress.map((prog: any) => {
              const subjectName = prog.lessons?.chapters?.subjects?.name || 'Môn học';
              const theme = getSubjectColorTheme(subjectName);
              return (
                <div key={prog.id} className="flex gap-3 items-start text-xs p-3 rounded-2xl border border-border/60 bg-background/60">
                  <div className={`h-8 w-8 rounded-xl ${theme.iconBg} ${theme.iconColor} border ${theme.iconBorder} flex items-center justify-center shrink-0 mt-0.5`}>
                    <SubjectIcon name={subjectName} className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 space-y-1 flex-1">
                    <p
                      className="font-extrabold text-foreground line-clamp-2 break-words leading-snug m-0"
                      title={prog.lessons?.title}
                    >
                      {prog.lessons?.title}
                    </p>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${theme.badgeBg} ${theme.badgeText} ${theme.badgeBorder}`}>
                        {subjectName}
                      </span>
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                        Đã hoàn thành
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
