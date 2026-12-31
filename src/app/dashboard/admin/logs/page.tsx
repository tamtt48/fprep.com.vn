import React from 'react';
import { getSupabaseServerClient, verifySessionToken } from '@/lib/supabase';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import AdminDashboardClient from '../AdminDashboardClient';
import { ShieldAlert } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminLogsPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get('supabase-jwt')?.value || '';
  if (!token) {
    redirect('/');
  }

  const payload = verifySessionToken(token);
  if (!payload || !payload.sub) {
    redirect('/');
  }
  if (payload.role !== 'admin') {
    redirect('/dashboard');
  }
  const currentUserId = payload.sub;

  const supabase = await getSupabaseServerClient();

  // TỐI ƯU TRUY VẤN SONG SONG BẰNG PROMISE.ALL
  const [
    profilesRes,
    auditLogsRes,
    classesRes,
    subjectsRes,
    teacherClassesRes
  ] = await Promise.all([
    supabase.from('profiles').select('id, email, role, created_at').order('created_at', { ascending: false }),
    supabase.from('audit_logs').select('id, actor_id, action, target_table, target_id, old_values, new_values, created_at, actor:profiles(email)').order('created_at', { ascending: false }).limit(200),
    supabase.from('classes').select('id, name, group_type, academic_year').order('name', { ascending: true }),
    supabase.from('subjects').select('id, name, group_type').order('name', { ascending: true }),
    supabase.from('teacher_classes').select('id, teacher_id, class_id, subject_id')
  ]);

  return (
    <div className="space-y-5 w-full animate-fade-in">
      <div className="relative overflow-hidden rounded-xl bg-white dark:bg-[#0B1B55]/90 border border-[#E2E8F0] dark:border-[#1B317A] shadow-[0_2px_10px_-3px_rgba(15,23,42,0.07)]">
        <div className="h-[3px] w-full bg-gradient-to-r from-[#0284C7] to-[#06B6D4]" />
        <div className="px-5 py-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#0284C7] to-[#06B6D4] text-white shadow-[0_6px_14px_-4px_rgba(2,132,199,0.5)] flex items-center justify-center shrink-0">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-[#0369A1] dark:text-cyan-400">
                Giám sát an ninh &amp; truy vết
              </span>
              <h1 className="text-lg sm:text-xl font-extrabold font-heading text-[#0B1B55] dark:text-white tracking-tight m-0">
                Nhật Ký Bảo Mật (Audit Logs)
              </h1>
              <p className="text-xs sm:text-[13px] text-[#475569] dark:text-slate-300 m-0 mt-0.5">
                Bản ghi đầy đủ các thao tác tạo, sửa, xóa dữ liệu kèm thông tin chi tiết.
              </p>
            </div>
          </div>
          <span className="px-3 py-1.5 rounded-lg bg-[#F0F9FF] dark:bg-cyan-500/20 border border-[#BAE6FD] dark:border-cyan-500/35 text-xs font-bold tabular-nums text-[#0369A1] dark:text-cyan-200 shrink-0 self-start sm:self-center">
            {auditLogsRes.data?.length || 0} bản ghi
          </span>
        </div>
      </div>

      <AdminDashboardClient
        initialProfiles={(profilesRes.data || []) as any}
        auditLogs={(auditLogsRes.data || []) as any}
        initialClasses={(classesRes.data || []) as any}
        subjects={(subjectsRes.data || []) as any}
        initialTeacherClasses={(teacherClassesRes.data || []) as any}
        token={token}
        currentUserId={currentUserId}
        viewMode="logs"
      />
    </div>
  );
}
