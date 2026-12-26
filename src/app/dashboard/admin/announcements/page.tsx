import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { getSupabaseServerClient, verifySessionToken } from '@/lib/supabase';
import AnnouncementManager from '../../teacher/AnnouncementManager';
import { Bell } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminAnnouncementsPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get('supabase-jwt')?.value || '';

  if (!token) {
    redirect('/');
  }

  const payload = verifySessionToken(token);
  if (!payload || !payload.sub) {
    redirect('/');
  }

  const adminId = payload.sub;
  const adminEmail = payload.email || '';
  const userRole = payload.role || 'admin';

  if (userRole !== 'admin') {
    redirect('/');
  }

  const supabase = await getSupabaseServerClient();

  // TỐI ƯU TRUY VẤN SONG SONG PROMISE.ALL
  const [announcementsRes, profilesRes] = await Promise.all([
    supabase.from('announcements').select('*').order('created_at', { ascending: false }),
    supabase.from('profiles').select('id, email, role').order('email', { ascending: true })
  ]);

  const dbAnnouncements = announcementsRes.data || [];
  const announcements = dbAnnouncements.map((a: any) => ({
    id: a.id,
    title: a.title,
    content: a.content,
    image_url: a.image_url || undefined,
    date: a.date,
    sender: a.sender,
    target_type: a.target_type || 'all',
    target_user_id: a.target_user_id || undefined,
  }));

  const allProfiles = profilesRes.data || [];

  return (
    <div className="space-y-5 w-full animate-fade-in">
      <div className="rounded-xl bg-white dark:bg-[#0B1B55]/85 border border-[#E5E7EB] dark:border-[#1B317A] px-5 py-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-[#F1F5F9] dark:bg-[#0D2063] border border-[#E5E7EB] dark:border-[#1E357E] flex items-center justify-center shrink-0 text-[#0F3D9E] dark:text-cyan-300">
            <Bell className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[#0F3D9E] dark:text-cyan-400">
              Truyền thông nội bộ
            </span>
            <h1 className="text-lg sm:text-xl font-bold font-heading text-[#0F172A] dark:text-white tracking-tight m-0">
              Quản Lý Thông Báo
            </h1>
            <p className="text-xs text-[#64748B] dark:text-slate-400 m-0 mt-0.5">
              Đăng tải bản tin và thông báo tới toàn hệ thống, giáo viên hoặc học sinh.
            </p>
          </div>
        </div>
        <span className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-[#0D2063] border border-[#E5E7EB] dark:border-[#1B317A] text-xs font-semibold tabular-nums text-[#0F172A] dark:text-white shrink-0 self-start sm:self-center">
          {announcements.length} thông báo
        </span>
      </div>

      <div className="bg-white dark:bg-[#0B1B55]/90 border border-[#E2E8F0] dark:border-[#1B317A] rounded-2xl p-5 sm:p-6 shadow-sm">
        <AnnouncementManager
          initialAnnouncements={announcements}
          userRole={userRole}
          token={token}
          userEmail={adminEmail}
          allProfiles={allProfiles}
        />
      </div>
    </div>
  );
}
