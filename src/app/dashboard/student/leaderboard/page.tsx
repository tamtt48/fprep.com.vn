import React from 'react';
import { getSupabaseServerClient, verifySessionToken } from '@/lib/supabase';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import TeacherLeaderboardClient from '@/app/dashboard/teacher/leaderboard/TeacherLeaderboardClient';

export const dynamic = 'force-dynamic';

export default async function StudentLeaderboardPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get('supabase-jwt')?.value || '';
  if (!token) {
    redirect('/');
  }

  const payload = verifySessionToken(token);
  if (!payload || !payload.sub) {
    redirect('/');
  }
  const currentUserId = payload.sub;

  const supabase = await getSupabaseServerClient();

  const [
    subjectsRes,
    allClassesRes,
    allExamsRes,
    studentsRes
  ] = await Promise.all([
    supabase.from('subjects').select('*').order('name'),
    supabase.from('classes').select('*').order('name'),
    supabase.from('exams').select('*, subjects(*)').order('created_at', { ascending: false }),
    supabase.from('student_details').select('*, classes(*)')
  ]);

  const allSubjects = subjectsRes.data || [];
  const allClasses = allClassesRes.data || [];
  const allExams = allExamsRes.data || [];
  const studentList = studentsRes.data || [];
  const studentUserIds = studentList.map((s: any) => s.student_id);

  // Lấy kết quả thi, profile và ảnh đại diện mới nhất của học sinh
  const [examResultsRes, profilesRes, avatarLogsRes] = await Promise.all([
    supabase
      .from('exam_results')
      .select('id, exam_id, student_id, score, correct_answers, total_questions, time_spent_seconds, created_at, exams(id, title, subject_id, exam_type)')
      .order('created_at', { ascending: false }),
    supabase
      .from('profiles')
      .select('*')
      .in('id', studentUserIds.length > 0 ? studentUserIds : [crypto.randomUUID()]),
    supabase
      .from('audit_logs')
      .select('target_id, new_values, created_at')
      .eq('target_table', 'student_details')
      .eq('action', 'UPDATE_STUDENT_PROFILE_SETTINGS')
      .order('created_at', { ascending: false })
      .limit(2000)
  ]);

  const avatarMap = new Map<string, string>();
  (avatarLogsRes.data || []).forEach((log: any) => {
    if (!log?.target_id || avatarMap.has(log.target_id)) return;
    const url = log?.new_values?.avatar_url;
    if (typeof url === 'string' && url.trim()) {
      avatarMap.set(log.target_id, url.trim());
    }
  });

  const enrichedStudents = studentList.map((s: any) => ({
    ...s,
    avatar_url: avatarMap.get(s.student_id) || s.avatar_url || null,
  }));

  const examResults = examResultsRes.data || [];
  const studentProfiles = profilesRes.data || [];

  return (
    <div className="space-y-6 w-full animate-fade-in">
      <TeacherLeaderboardClient
        teacherId={currentUserId}
        subjectName="Tất cả các môn"
        mySubjectId=""
        allSubjects={allSubjects}
        isHOD={true}
        userRole="student"
        isStudentView={true}
        classes={allClasses}
        assignedClassIds={[]}
        students={enrichedStudents}
        studentProfiles={studentProfiles}
        exams={allExams}
        examResults={examResults as any}
      />
    </div>
  );
}
