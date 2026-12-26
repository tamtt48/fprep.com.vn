import React from 'react';
import { getSupabaseServerClient, verifySessionToken } from '@/lib/supabase';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import SupportRequestManager from '../SupportRequestManager';
import { MessageSquare } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function StudentSupportPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get('supabase-jwt')?.value || '';
  if (!token) {
    redirect('/');
  }

  const payload = verifySessionToken(token);
  if (!payload || !payload.sub) {
    redirect('/');
  }
  const studentId = payload.sub;

  const supabase = await getSupabaseServerClient();

  // 1. Lấy thông tin học sinh từ student_details
  const { data: studentDetail } = await supabase
    .from('student_details')
    .select('*, classes(name)')
    .eq('student_id', studentId)
    .maybeSingle();

  // Lấy các môn học để chọn
  const { data: dbSubjects } = await supabase
    .from('subjects')
    .select('*');

  // Lấy tất cả tài khoản hệ thống để đối chiếu người trả lời
  const { data: allProfiles } = await supabase
    .from('profiles')
    .select('*');

  // Lấy lịch sử yêu cầu hỗ trợ chuyên môn của học sinh này
  const { data: dbSupportRequests } = await supabase
    .from('support_requests')
    .select('*')
    .eq('student_id', studentId || crypto.randomUUID())
    .order('created_at', { ascending: false });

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
              Kênh học thuật chuyên môn
            </span>
            <h1 className="text-lg sm:text-xl font-extrabold font-heading text-[#0B1B55] dark:text-white tracking-tight m-0">
              Hỏi Đáp Hỗ Trợ Học Tập
            </h1>
            <p className="text-xs sm:text-[13px] text-[#475569] dark:text-slate-300 m-0 mt-0.5">
              Gửi câu hỏi thắc mắc đến thầy cô tổ bộ môn để nhận giải đáp trực tiếp.
            </p>
          </div>
        </div>
      </div>

      <SupportRequestManager
        initialRequests={dbSupportRequests || []}
        studentId={studentId || ''}
        studentName={studentDetail?.full_name || 'Học sinh'}
        className={studentDetail?.classes?.name || '12T1'}
        token={token}
        subjects={dbSubjects || []}
        profiles={allProfiles || []}
      />
    </div>
  );
}
