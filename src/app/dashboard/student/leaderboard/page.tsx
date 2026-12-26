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
    supabase.from('subjects').select('id, name, group_type').order('name'),
    supabase.from('classes').select('id, name, group_type, academic_year').order('name'),
    supabase.from('exams').select('id, title, subject_id, exam_type, duration_minutes, created_at, subjects(name)').order('created_at', { ascending: false }),
    supabase.from('student_details').select('student_id, full_name, mshs, class_id, classes(id, name)')
  ]);

  const allSubjects = subjectsRes.data || [];
  const allClasses = allClassesRes.data || [];
  const allExams = allExamsRes.data || [];
  const studentList = studentsRes.data || [];
  const studentUserIds = studentList.map((s: any) => s.student_id);

  // Lấy kết quả thi, email (chỉ dùng phía máy chủ để suy ra tên hiển thị khi thiếu full_name) và ảnh đại diện
  const [examResultsRes, profilesRes, avatarLogsRes] = await Promise.all([
    supabase
      .from('exam_results')
      .select('id, exam_id, student_id, score, correct_answers, total_questions, time_spent_seconds, created_at, exams(id, title, subject_id, exam_type)')
      .order('created_at', { ascending: false }),
    supabase
      .from('profiles')
      .select('id, email')
      .in('id', studentUserIds.length > 0 ? studentUserIds : [crypto.randomUUID()]),
    supabase
      .from('audit_logs')
      .select('target_id, new_values, created_at')
      .eq('target_table', 'student_details')
      .eq('action', 'UPDATE_STUDENT_PROFILE_SETTINGS')
      .order('created_at', { ascending: false })
      .limit(2000)
  ]);

  const emailNameMap = new Map<string, string>();
  (profilesRes.data || []).forEach((p: any) => {
    if (p?.id && typeof p.email === 'string' && p.email.includes('@')) {
      emailNameMap.set(p.id, p.email.split('@')[0]);
    }
  });

  const avatarMap = new Map<string, string>();
  (avatarLogsRes.data || []).forEach((log: any) => {
    if (!log?.target_id || avatarMap.has(log.target_id)) return;
    const url = log?.new_values?.avatar_url;
    if (typeof url === 'string' && url.trim()) {
      avatarMap.set(log.target_id, url.trim());
    }
  });

  // Chỉ truyền đúng các trường hiển thị công khai trên Bảng xếp hạng — KHÔNG gửi email của học sinh khác
  const enrichedStudents = studentList.map((s: any) => ({
    student_id: s.student_id,
    full_name: (s.full_name && String(s.full_name).trim()) || emailNameMap.get(s.student_id) || 'Học sinh',
    mshs: s.mshs || '',
    class_id: s.class_id || null,
    classes: s.classes || null,
    avatar_url: avatarMap.get(s.student_id) || null,
  }));

  const examResults = examResultsRes.data || [];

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
        studentProfiles={[]}
        exams={allExams}
        examResults={examResults as any}
      />
    </div>
  );
}
