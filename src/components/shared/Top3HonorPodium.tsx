'use client';

import React, { useState } from 'react';
import { Crown, Medal, Award } from 'lucide-react';

export interface Top3HonorStudent {
  studentId: string;
  fullName: string;
  className: string;
  mshs?: string;
  avatarUrl?: string | null;
  avgScore: number | string;
  maxScore: number | string;
  examCount: number;
}

/**
 * Lấy chữ cái đầu của từng từ trong họ và tên (ví dụ: "Nguyễn Minh Kha" -> "NMK").
 */
export function getNameInitials(fullName: string): string {
  const cleaned = String(fullName || '').trim();
  if (!cleaned) return 'HS';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return parts
    .slice(0, 4)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');
}

function LaurelWreath({
  side,
  stroke,
  fill,
}: {
  side: 'left' | 'right';
  stroke: string;
  fill: string;
}) {
  return (
    <svg
      viewBox="0 0 64 132"
      fill="none"
      aria-hidden="true"
      className={`w-10 h-24 sm:w-12 sm:h-28 shrink-0 pointer-events-none select-none ${
        side === 'right' ? '-scale-x-100' : ''
      }`}
    >
      {/* Thân vòng nguyệt quế */}
      <path
        d="M52 122 C24 108, 12 72, 22 36 C26 22, 34 12, 42 6"
        stroke={stroke}
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.9"
      />
      {/* Các lá nguyệt quế bên ngoài & bên trong */}
      <path d="M40 112 C28 118, 16 112, 12 102 C22 100, 32 104, 40 112 Z" fill={fill} opacity="0.95" />
      <path d="M31 99 C18 103, 8 95, 6 84 C16 84, 25 89, 31 99 Z" fill={fill} opacity="0.95" />
      <path d="M24 84 C11 85, 3 76, 3 64 C13 66, 21 73, 24 84 Z" fill={fill} opacity="0.92" />
      <path d="M21 67 C9 66, 3 56, 6 44 C15 48, 21 56, 21 67 Z" fill={fill} opacity="0.9" />
      <path d="M23 50 C12 46, 8 36, 13 25 C21 31, 24 40, 23 50 Z" fill={fill} opacity="0.9" />
      <path d="M29 33 C20 27, 19 16, 26 8 C32 15, 33 24, 29 33 Z" fill={fill} opacity="0.88" />

      <path d="M41 103 C38 92, 42 82, 51 77 C52 88, 48 97, 41 103 Z" fill={fill} opacity="0.8" />
      <path d="M32 88 C31 77, 36 68, 45 64 C44 74, 40 83, 32 88 Z" fill={fill} opacity="0.78" />
      <path d="M27 72 C27 61, 34 53, 43 51 C41 61, 35 68, 27 72 Z" fill={fill} opacity="0.76" />
      <path d="M26 55 C28 45, 35 38, 44 37 C41 46, 34 52, 26 55 Z" fill={fill} opacity="0.75" />
      <path d="M29 39 C33 30, 41 25, 49 26 C44 34, 37 38, 29 39 Z" fill={fill} opacity="0.74" />
    </svg>
  );
}

function HonorCard({
  student,
  rank,
}: {
  student: Top3HonorStudent;
  rank: 1 | 2 | 3;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const showAvatar = Boolean(student.avatarUrl && student.avatarUrl.trim() && !imgFailed);
  const initials = getNameInitials(student.fullName);

  const config =
    rank === 1
      ? {
          orderClass: 'order-1 md:order-2 md:-translate-y-2',
          border: 'border-[#FACC15]/70 shadow-[0_14px_34px_-10px_rgba(3,20,71,0.65)]',
          stageBg: 'from-[#031347] via-[#0B329B] to-[#041856]',
          ringColor: 'ring-[#FDE047] shadow-[0_0_24px_rgba(250,204,21,0.38)]',
          wreathStroke: '#BAE6FD',
          wreathFill: '#93C5FD',
          pillBg: 'bg-gradient-to-r from-[#0B3BA8] via-[#1D4ED8] to-[#0B3BA8] border-[#93C5FD]/90',
          badgeClass: 'bg-[#FACC15]/20 text-[#FEF08A] border-[#FACC15]/45',
          badgeLabel: 'Quán Quân',
          badgeIcon: <Crown className="w-3.5 h-3.5 text-[#FDE047]" />,
          rankColor: 'text-[#FDE047]/85',
          circleSize: 'w-20 h-20 sm:w-24 sm:h-24',
          initialsSize: 'text-xl sm:text-2xl',
          initialsBg: 'bg-gradient-to-br from-[#DBEAFE] via-[#EFF6FF] to-[#BFDBFE] text-[#0B2D8A]',
          statPrimary: 'text-[#FDE047]',
        }
      : rank === 2
      ? {
          orderClass: 'order-2 md:order-1',
          border: 'border-[#93C5FD]/55 shadow-[0_10px_26px_-10px_rgba(3,20,71,0.5)]',
          stageBg: 'from-[#041447] via-[#0A2C87] to-[#041447]',
          ringColor: 'ring-[#CBD5E1] shadow-[0_0_18px_rgba(147,197,253,0.3)]',
          wreathStroke: '#BFDBFE',
          wreathFill: '#93C5FD',
          pillBg: 'bg-gradient-to-r from-[#0D358C] via-[#1E40AF] to-[#0D358C] border-[#BFDBFE]/80',
          badgeClass: 'bg-white/15 text-[#E2E8F0] border-white/30',
          badgeLabel: 'Á Quân',
          badgeIcon: <Medal className="w-3.5 h-3.5 text-[#E2E8F0]" />,
          rankColor: 'text-[#BFDBFE]/80',
          circleSize: 'w-18 h-18 sm:w-20 sm:h-20',
          initialsSize: 'text-lg sm:text-xl',
          initialsBg: 'bg-gradient-to-br from-[#E2E8F0] via-[#F8FAFC] to-[#CBD5E1] text-[#0F2A6B]',
          statPrimary: 'text-[#7DD3FC]',
        }
      : {
          orderClass: 'order-3',
          border: 'border-[#FDBA74]/55 shadow-[0_10px_26px_-10px_rgba(3,20,71,0.5)]',
          stageBg: 'from-[#041447] via-[#0A2C87] to-[#041447]',
          ringColor: 'ring-[#FDBA74] shadow-[0_0_18px_rgba(251,146,60,0.28)]',
          wreathStroke: '#BAE6FD',
          wreathFill: '#7DD3FC',
          pillBg: 'bg-gradient-to-r from-[#0D358C] via-[#1E40AF] to-[#0D358C] border-[#FDBA74]/80',
          badgeClass: 'bg-[#FB923C]/20 text-[#FED7AA] border-[#FDBA74]/40',
          badgeLabel: 'Quý Quân',
          badgeIcon: <Award className="w-3.5 h-3.5 text-[#FDBA74]" />,
          rankColor: 'text-[#FDBA74]/85',
          circleSize: 'w-18 h-18 sm:w-20 sm:h-20',
          initialsSize: 'text-lg sm:text-xl',
          initialsBg: 'bg-gradient-to-br from-[#FFEDD5] via-[#FFF7ED] to-[#FED7AA] text-[#9A3412]',
          statPrimary: 'text-[#FDBA74]',
        };

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border bg-gradient-to-b ${config.stageBg} ${config.border} ${config.orderClass} text-white flex flex-col justify-between transition-transform duration-200 hover:-translate-y-1`}
    >
      {/* Ánh sáng sân khấu xanh cyan ở 2 góc trên & tia sáng dọc giữa */}
      <div className="pointer-events-none absolute -top-10 -left-10 w-32 h-32 rounded-full bg-[#00DFFF]/25 blur-2xl" />
      <div className="pointer-events-none absolute -top-10 -right-10 w-32 h-32 rounded-full bg-[#00DFFF]/25 blur-2xl" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.28),transparent_70%)]" />
      {/* Dải sóng xanh trang trí 2 góc dưới */}
      <div className="pointer-events-none absolute -bottom-8 -left-8 w-24 h-24 rounded-full bg-[#38BDF8]/20 blur-xl" />
      <div className="pointer-events-none absolute -bottom-8 -right-8 w-24 h-24 rounded-full bg-[#38BDF8]/20 blur-xl" />

      {/* Hàng trên: Huy hiệu danh hiệu & số thứ hạng */}
      <div className="relative z-10 flex items-center justify-between px-4 pt-3.5">
        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border backdrop-blur-sm ${config.badgeClass}`}>
          {config.badgeIcon}
          {config.badgeLabel}
        </span>
        <span className={`text-xl font-black tabular-nums leading-none ${config.rankColor}`}>
          #{rank}
        </span>
      </div>

      {/* Khu vực trung tâm: Vòng nguyệt quế + Avatar tròn (hoặc NMK) + Bảng tên */}
      <div className="relative z-10 flex flex-col items-center px-3 pt-2 pb-3">
        {rank === 1 && (
          <Crown className="w-6 h-6 text-[#FDE047] drop-shadow-[0_2px_8px_rgba(250,204,21,0.7)] mb-0.5" />
        )}

        <div className="flex items-center justify-center gap-1">
          <LaurelWreath side="left" stroke={config.wreathStroke} fill={config.wreathFill} />

          <div
            className={`${config.circleSize} rounded-full ring-[3px] ${config.ringColor} overflow-hidden flex items-center justify-center shrink-0 relative z-10 ${
              showAvatar ? 'bg-white' : config.initialsBg
            }`}
          >
            {showAvatar ? (
              <img
                src={student.avatarUrl!}
                alt={student.fullName}
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <span className={`font-black font-heading tracking-wider select-none ${config.initialsSize}`}>
                {initials}
              </span>
            )}
          </div>

          <LaurelWreath side="right" stroke={config.wreathStroke} fill={config.wreathFill} />
        </div>

        {/* Bảng tên xanh viền sáng chồng nhẹ đáy vòng tròn giống mẫu */}
        <div
          className={`relative z-20 -mt-3 max-w-[95%] px-3.5 py-1 rounded-full border shadow-md text-center ${config.pillBg}`}
        >
          <p className="text-xs sm:text-[13px] font-bold text-white truncate m-0 leading-snug">
            {student.fullName}
            {student.className ? ` ${student.className}` : ''}
          </p>
        </div>

        {student.mshs && (
          <span className="text-[10px] font-medium text-blue-200/80 mt-1.5 tracking-wide">
            MSHS: {student.mshs}
          </span>
        )}
      </div>

      {/* Dải chỉ số phía dưới */}
      <div className="relative z-10 grid grid-cols-3 divide-x divide-white/15 border-t border-white/15 bg-[#020B2E]/55 backdrop-blur-sm py-2.5 px-2 text-center">
        <div>
          <span className="block text-[9px] font-semibold text-blue-200/80 uppercase tracking-wider">Điểm TB</span>
          <span className={`text-sm sm:text-base font-extrabold tabular-nums ${config.statPrimary}`}>
            {student.avgScore}
          </span>
        </div>
        <div>
          <span className="block text-[9px] font-semibold text-blue-200/80 uppercase tracking-wider">Cao nhất</span>
          <span className="text-sm sm:text-base font-extrabold tabular-nums text-emerald-300">
            {student.maxScore}
          </span>
        </div>
        <div>
          <span className="block text-[9px] font-semibold text-blue-200/80 uppercase tracking-wider">Đã nộp</span>
          <span className="text-sm sm:text-base font-extrabold tabular-nums text-white">
            {student.examCount} đề
          </span>
        </div>
      </div>
    </div>
  );
}

export default function Top3HonorPodium({ top3 }: { top3: Top3HonorStudent[] }) {
  if (!top3 || top3.length === 0) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 items-end">
      {top3[1] && <HonorCard student={top3[1]} rank={2} />}
      {top3[0] && <HonorCard student={top3[0]} rank={1} />}
      {top3[2] && <HonorCard student={top3[2]} rank={3} />}
    </div>
  );
}

function CompactHonorCard({
  student,
  rank,
  onSelect,
}: {
  student: Top3HonorStudent;
  rank: number;
  onSelect?: (studentId: string) => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const showAvatar = Boolean(student.avatarUrl && student.avatarUrl.trim() && !imgFailed);
  const initials = getNameInitials(student.fullName);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#7DD3FC]/40 bg-gradient-to-b from-[#041447] via-[#0A2C87] to-[#041856] shadow-[0_8px_22px_-10px_rgba(3,20,71,0.55)] text-white flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#38BDF8]/70">
      {/* Ánh sáng sân khấu xanh cyan ở 2 góc trên */}
      <div className="pointer-events-none absolute -top-8 -left-8 w-24 h-24 rounded-full bg-[#00DFFF]/20 blur-2xl" />
      <div className="pointer-events-none absolute -top-8 -right-8 w-24 h-24 rounded-full bg-[#00DFFF]/20 blur-2xl" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.22),transparent_70%)]" />

      {/* Hàng trên: số thứ hạng */}
      <div className="relative z-10 flex items-center justify-between px-3.5 pt-3">
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/12 text-[#BAE6FD] border border-white/20">
          Vinh danh
        </span>
        <span className="text-base font-black tabular-nums text-[#7DD3FC] leading-none">
          #{rank}
        </span>
      </div>

      {/* Vòng nguyệt quế + Avatar (hoặc NMK) + Bảng tên */}
      <div className="relative z-10 flex flex-col items-center px-2.5 pt-1.5 pb-2.5">
        <div className="flex items-center justify-center gap-0.5">
          <svg viewBox="0 0 64 132" fill="none" aria-hidden="true" className="w-7 h-16 shrink-0 pointer-events-none select-none">
            <path d="M52 122 C24 108, 12 72, 22 36 C26 22, 34 12, 42 6" stroke="#BAE6FD" strokeWidth="2.4" strokeLinecap="round" opacity="0.9" />
            <path d="M40 112 C28 118, 16 112, 12 102 C22 100, 32 104, 40 112 Z" fill="#93C5FD" opacity="0.95" />
            <path d="M31 99 C18 103, 8 95, 6 84 C16 84, 25 89, 31 99 Z" fill="#93C5FD" opacity="0.95" />
            <path d="M24 84 C11 85, 3 76, 3 64 C13 66, 21 73, 24 84 Z" fill="#93C5FD" opacity="0.92" />
            <path d="M21 67 C9 66, 3 56, 6 44 C15 48, 21 56, 21 67 Z" fill="#93C5FD" opacity="0.9" />
            <path d="M23 50 C12 46, 8 36, 13 25 C21 31, 24 40, 23 50 Z" fill="#93C5FD" opacity="0.9" />
            <path d="M29 33 C20 27, 19 16, 26 8 C32 15, 33 24, 29 33 Z" fill="#93C5FD" opacity="0.88" />
          </svg>

          <div
            className={`w-14 h-14 rounded-full ring-2 ring-[#93C5FD] shadow-[0_0_14px_rgba(56,189,248,0.28)] overflow-hidden flex items-center justify-center shrink-0 relative z-10 ${
              showAvatar ? 'bg-white' : 'bg-gradient-to-br from-[#DBEAFE] via-[#EFF6FF] to-[#BFDBFE] text-[#0B2D8A]'
            }`}
          >
            {showAvatar ? (
              <img
                src={student.avatarUrl!}
                alt={student.fullName}
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <span className="font-black font-heading text-base tracking-wider select-none">
                {initials}
              </span>
            )}
          </div>

          <svg viewBox="0 0 64 132" fill="none" aria-hidden="true" className="w-7 h-16 shrink-0 pointer-events-none select-none -scale-x-100">
            <path d="M52 122 C24 108, 12 72, 22 36 C26 22, 34 12, 42 6" stroke="#BAE6FD" strokeWidth="2.4" strokeLinecap="round" opacity="0.9" />
            <path d="M40 112 C28 118, 16 112, 12 102 C22 100, 32 104, 40 112 Z" fill="#93C5FD" opacity="0.95" />
            <path d="M31 99 C18 103, 8 95, 6 84 C16 84, 25 89, 31 99 Z" fill="#93C5FD" opacity="0.95" />
            <path d="M24 84 C11 85, 3 76, 3 64 C13 66, 21 73, 24 84 Z" fill="#93C5FD" opacity="0.92" />
            <path d="M21 67 C9 66, 3 56, 6 44 C15 48, 21 56, 21 67 Z" fill="#93C5FD" opacity="0.9" />
            <path d="M23 50 C12 46, 8 36, 13 25 C21 31, 24 40, 23 50 Z" fill="#93C5FD" opacity="0.9" />
            <path d="M29 33 C20 27, 19 16, 26 8 C32 15, 33 24, 29 33 Z" fill="#93C5FD" opacity="0.88" />
          </svg>
        </div>

        {/* Bảng tên viên thuốc chồng đáy vòng tròn */}
        <div className="relative z-20 -mt-2.5 max-w-[96%] px-3 py-0.5 rounded-full bg-gradient-to-r from-[#0D358C] via-[#1E40AF] to-[#0D358C] border border-[#93C5FD]/85 shadow-md text-center">
          <p className="text-[11px] sm:text-xs font-bold text-white truncate m-0 leading-snug">
            {student.fullName}
            {student.className ? ` ${student.className}` : ''}
          </p>
        </div>

        {student.mshs && (
          <span className="text-[9px] font-medium text-blue-200/80 mt-1 tracking-wide">
            MSHS: {student.mshs}
          </span>
        )}
      </div>

      {/* Dải chỉ số phía dưới */}
      <div className="relative z-10 border-t border-white/15 bg-[#020B2E]/55 backdrop-blur-sm">
        <div className="grid grid-cols-3 divide-x divide-white/15 py-2 px-1 text-center">
          <div>
            <span className="block text-[8px] font-semibold text-blue-200/80 uppercase">Điểm TB</span>
            <span className="text-xs font-extrabold tabular-nums text-[#7DD3FC]">{student.avgScore}</span>
          </div>
          <div>
            <span className="block text-[8px] font-semibold text-blue-200/80 uppercase">Cao nhất</span>
            <span className="text-xs font-extrabold tabular-nums text-emerald-300">{student.maxScore}</span>
          </div>
          <div>
            <span className="block text-[8px] font-semibold text-blue-200/80 uppercase">Đã nộp</span>
            <span className="text-xs font-extrabold tabular-nums text-white">{student.examCount} đề</span>
          </div>
        </div>
        {onSelect && (
          <button
            type="button"
            onClick={() => onSelect(student.studentId)}
            className="w-full py-1.5 border-t border-white/15 text-[11px] font-bold text-[#BAE6FD] hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            Xem chi tiết bài làm
          </button>
        )}
      </div>
    </div>
  );
}

export function Top7HonorGrid({
  students,
  onSelectStudent,
}: {
  students: Top3HonorStudent[];
  onSelectStudent?: (studentId: string) => void;
}) {
  if (!students || students.length === 0) return null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 pt-1">
      {students.map((student, idx) => (
        <CompactHonorCard
          key={student.studentId}
          student={student}
          rank={idx + 4}
          onSelect={onSelectStudent}
        />
      ))}
    </div>
  );
}
