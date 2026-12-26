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
      {/* HEADER HỎI ĐÁP */}
      <div className="relative overflow-hidden rounded-xl bg-white dark:bg-[#0B1B55]/90 border border-[#E2E8F0] dark:border-[#1B317A] shadow-[0_2px_10px_-3px_rgba(15,23,42,0.07)]">
        <div className="h-[3px] w-full bg-gradient-to-r from-[#0891B2] to-[#22D3EE]" />
        <div className="px-5 py-4 sm:px-6 sm:py-5 flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#0891B2] to-[#22D3EE] text-white shadow-[0_6px_14px_-4px_rgba(8,145,178,0.45)] flex items-center justify-center shrink-0">
            <MessageSquare className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[#0E7490] dark:text-cyan-400">
              Giải đáp thắc mắc học thuật
            </span>
            <h1 className="text-lg sm:text-xl font-extrabold font-heading text-[#0B1B55] dark:text-white tracking-tight m-0">
              Hỏi Đáp Hỗ Trợ Học Sinh
            </h1>
            <p className="text-xs sm:text-[13px] text-[#475569] dark:text-slate-300 m-0 mt-0.5">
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
