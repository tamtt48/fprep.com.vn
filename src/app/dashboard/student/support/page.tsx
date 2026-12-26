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
      {/* HEADER HỎI ĐÁP GỌN GÀNG, CHUYÊN NGHIỆP */}
      <div className="rounded-xl bg-white dark:bg-[#0B1B55]/85 border border-[#E5E7EB] dark:border-[#1B317A] px-5 py-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-[#F1F5F9] dark:bg-[#0D2063] border border-[#E5E7EB] dark:border-[#1E357E] flex items-center justify-center shrink-0 text-[#0F3D9E] dark:text-cyan-300">
            <MessageSquare className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[#0F3D9E] dark:text-cyan-400">
              Kênh học thuật chuyên môn
            </span>
            <h1 className="text-lg sm:text-xl font-bold font-heading text-[#0F172A] dark:text-white tracking-tight m-0">
              Hỏi Đáp Hỗ Trợ Học Tập
            </h1>
            <p className="text-xs text-[#64748B] dark:text-slate-400 m-0 mt-0.5">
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
