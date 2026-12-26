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

  return (
    <div className="space-y-5 w-full animate-fade-in">
      <div className="rounded-xl bg-white dark:bg-[#0B1B55]/85 border border-[#E5E7EB] dark:border-[#1B317A] px-5 py-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-[#F1F5F9] dark:bg-[#0D2063] border border-[#E5E7EB] dark:border-[#1E357E] flex items-center justify-center shrink-0 text-[#0F3D9E] dark:text-cyan-300">
            <Users className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[#0F3D9E] dark:text-cyan-400">
              Quản trị tài khoản &amp; lớp học
            </span>
            <h1 className="text-lg sm:text-xl font-bold font-heading text-[#0F172A] dark:text-white tracking-tight m-0">
              Quản Lý Tài Khoản &amp; Phân Quyền
            </h1>
            <p className="text-xs text-[#64748B] dark:text-slate-400 m-0 mt-0.5">
              Phân quyền người dùng, tổ chức lớp khối 12 theo năm học và phân công giảng dạy.
            </p>
          </div>
        </div>
        <span className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-[#0D2063] border border-[#E5E7EB] dark:border-[#1B317A] text-xs font-semibold tabular-nums text-[#0F172A] dark:text-white shrink-0 self-start sm:self-center">
          {profilesData.length} tài khoản
        </span>
      </div>

      <AdminDashboardClient
        initialProfiles={profilesData}
        auditLogs={auditLogsRes.data || []}
        studyLogs={[]}
        studentDetails={studentDetailsData}
        lessons={[]}
        initialClasses={classesRes.data || []}
        subjects={subjectsRes.data || []}
        initialTeacherClasses={teacherClassesRes.data || []}
        token={token}
        currentUserId={currentUserId}
        viewMode="users"
      />
    </div>
  );
}
