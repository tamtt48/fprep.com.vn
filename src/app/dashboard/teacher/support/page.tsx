import React from 'react';
import { getSupabaseServerClient, verifySessionToken } from '@/lib/supabase';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import TeacherSupportManager from '../TeacherSupportManager';
import { MessageSquare } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function TeacherSupportPage() {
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

  // TỐI ƯU TRUY VẤN SONG SONG PROMISE.ALL
  const [subjectsRes, supportRequestsRes] = await Promise.all([
    supabase.from('subjects').select('*'),
    supabase.from('support_requests').select('*').order('created_at', { ascending: false })
  ]);

  return (
    <div className="space-y-5 w-full animate-fade-in">
      {/* HEADER HỎI ĐÁP GỌN GÀNG, CHUYÊN NGHIỆP */}
      <div className="rounded-xl bg-white dark:bg-[#0B1B55]/85 border border-[#E5E7EB] dark:border-[#1B317A] px-5 py-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-[#F1F5F9] dark:bg-[#0D2063] border border-[#E5E7EB] dark:border-[#1E357E] flex items-center justify-center shrink-0 text-[#0F3D9E] dark:text-cyan-300">
            <MessageSquare className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[#0F3D9E] dark:text-cyan-400">
              Giải đáp thắc mắc học thuật
            </span>
            <h1 className="text-lg sm:text-xl font-bold font-heading text-[#0F172A] dark:text-white tracking-tight m-0">
              Hỏi Đáp Hỗ Trợ Học Sinh
            </h1>
            <p className="text-xs text-[#64748B] dark:text-slate-400 m-0 mt-0.5">
              Xem và trả lời các câu hỏi chuyên môn do học sinh gửi lên hệ thống.
            </p>
          </div>
        </div>
      </div>

      <TeacherSupportManager
        initialRequests={supportRequestsRes.data || []}
        teacherId={teacherId || ''}
        token={token}
        subjects={subjectsRes.data || []}
      />
    </div>
  );
}
