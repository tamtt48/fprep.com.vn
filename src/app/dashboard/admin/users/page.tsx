import React from 'react';
import { getSupabaseServerClient, verifySessionToken, fetchAllRows } from '@/lib/supabase';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import AdminDashboardClient from '../AdminDashboardClient';
import { Users } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminUsersPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get('supabase-jwt')?.value || '';
  if (!token) {
    redirect('/');
  }

  const payload = verifySessionToken(token);
  if (!payload || !payload.sub) {
    redirect('/');
  }
  if (payload.role !== 'admin' && payload.role !== 'head_of_department') {
    redirect('/dashboard');
  }
  const currentUserId = payload.sub;
  const adminEmail = payload.email || 'Admin';

  const supabase = await getSupabaseServerClient();

  // TỐI ƯU TRUY VẤN SONG SONG BẰNG PROMISE.ALL
  const [
    profilesData,
    auditLogsRes,
    studentDetailsData,
    classesRes,
    subjectsRes,
    teacherClassesRes
  ] = await Promise.all([
    fetchAllRows(
      (from, to) =>
        supabase
          .from('profiles')
          .select('*', { count: 'exact' })
          .order('created_at', { ascending: false })
          .order('id', { ascending: true })
          .range(from, to),
      1000,
      10000
    ),
    supabase.from('audit_logs').select('*, actor:profiles(email)').order('created_at', { ascending: false }).limit(500),
    fetchAllRows(
      (from, to) =>
        supabase
          .from('student_details')
          .select('*', { count: 'exact' })
          .order('student_id', { ascending: true })
          .range(from, to),
      1000,
      10000
    ),
    supabase.from('classes').select('*').order('name', { ascending: true }),
    supabase.from('subjects').select('*').order('name', { ascending: true }),
    supabase.from('teacher_classes').select('*')
  ]);

  const allProfiles = profilesData;
  const allStudentDetails = studentDetailsData;
  const allClasses = classesRes.data || [];
  const allSubjects = subjectsRes.data || [];
  const allTeacherClasses = teacherClassesRes.data || [];

  let scopedProfiles = allProfiles;
  let scopedStudentDetails = allStudentDetails;
  let scopedClasses = allClasses;
  let scopedSubjects = allSubjects;
  let scopedTeacherClasses = allTeacherClasses;

  if (payload.role === 'head_of_department') {
    const hodSubjectIds = new Set(
      allTeacherClasses
        .filter((tc: any) => tc.teacher_id === currentUserId && tc.subject_id)
        .map((tc: any) => tc.subject_id)
    );
    const deptTeacherClasses = allTeacherClasses.filter((tc: any) => hodSubjectIds.has(tc.subject_id));
    const hodTeacherIds = new Set(deptTeacherClasses.map((tc: any) => tc.teacher_id).filter(Boolean));
    hodTeacherIds.add(currentUserId);

    const hodClassIds = new Set(deptTeacherClasses.map((tc: any) => tc.class_id).filter(Boolean));

    scopedSubjects = allSubjects.filter((s: any) => hodSubjectIds.has(s.id));
    scopedClasses = allClasses.filter((c: any) => hodClassIds.has(c.id));
    scopedTeacherClasses = deptTeacherClasses;
    scopedStudentDetails = allStudentDetails.filter((sd: any) => sd.class_id && hodClassIds.has(sd.class_id));
    const hodStudentIds = new Set(scopedStudentDetails.map((sd: any) => sd.student_id));

    scopedProfiles = allProfiles.filter(
      (p: any) => p.id === currentUserId || hodTeacherIds.has(p.id) || hodStudentIds.has(p.id)
    );
  }

  return (
    <div className="space-y-5 w-full animate-fade-in">
      <div className="relative overflow-hidden rounded-xl bg-white dark:bg-[#0B1B55]/90 border border-[#E2E8F0] dark:border-[#1B317A] shadow-[0_2px_10px_-3px_rgba(15,23,42,0.07)]">
        <div className="h-[3px] w-full bg-gradient-to-r from-[#1746D1] to-[#2563EB]" />
        <div className="px-5 py-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#1746D1] to-[#2563EB] text-white shadow-[0_6px_14px_-4px_rgba(23,70,209,0.5)] flex items-center justify-center shrink-0">
              <Users className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-[#1746D1] dark:text-blue-400">
                Quản trị tài khoản &amp; lớp học
              </span>
              <h1 className="text-lg sm:text-xl font-extrabold font-heading text-[#0B1B55] dark:text-white tracking-tight m-0">
                Quản Lý Tài Khoản &amp; Phân Quyền
              </h1>
              <p className="text-xs sm:text-[13px] text-[#475569] dark:text-slate-300 m-0 mt-0.5">
                {payload.role === 'head_of_department'
                  ? 'Phân quyền giáo viên trong bộ môn và học sinh các lớp giảng dạy.'
                  : 'Phân quyền người dùng, tổ chức lớp khối 12 theo năm học và phân công giảng dạy.'}
              </p>
            </div>
          </div>
          <span className="px-3 py-1.5 rounded-lg bg-[#EFF6FF] dark:bg-[#1746D1]/20 border border-[#BFDBFE] dark:border-blue-500/30 text-xs font-bold tabular-nums text-[#1746D1] dark:text-blue-200 shrink-0 self-start sm:self-center">
            {scopedProfiles.length} tài khoản
          </span>
        </div>
      </div>

      <AdminDashboardClient
        initialProfiles={scopedProfiles}
        auditLogs={payload.role === 'head_of_department' ? [] : (auditLogsRes.data || [])}
        studyLogs={[]}
        studentDetails={scopedStudentDetails}
        lessons={[]}
        initialClasses={scopedClasses}
        subjects={scopedSubjects}
        initialTeacherClasses={scopedTeacherClasses}
        token={token}
        currentUserId={currentUserId}
        viewMode="users"
      />
    </div>
  );
}
