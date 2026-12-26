'use client';

import React, { useState } from 'react';
import { Crown, Medal, Award, Star } from 'lucide-react';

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

function GoldLaurelWreath({
  side,
  sizeClass = 'w-10 h-24 sm:w-12 sm:h-28',
}: {
  side: 'left' | 'right';
  sizeClass?: string;
}) {
  const gradId = side === 'left' ? 'goldLaurelL' : 'goldLaurelR';
  return (
    <svg
      viewBox="0 0 64 132"
      fill="none"
      aria-hidden="true"
      className={`${sizeClass} shrink-0 pointer-events-none select-none ${
        side === 'right' ? '-scale-x-100' : ''
      }`}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="64" y2="132" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="45%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
      </defs>
      {/* Thân vòng nguyệt quế vàng ánh kim */}
      <path
        d="M52 122 C24 108, 12 72, 22 36 C26 22, 34 12, 42 6"
        stroke={`url(#${gradId})`}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Các lá nguyệt quế ngoài */}
      <path d="M40 112 C28 118, 16 112, 12 102 C22 100, 32 104, 40 112 Z" fill={`url(#${gradId})`} />
      <path d="M31 99 C18 103, 8 95, 6 84 C16 84, 25 89, 31 99 Z" fill={`url(#${gradId})`} />
      <path d="M24 84 C11 85, 3 76, 3 64 C13 66, 21 73, 24 84 Z" fill={`url(#${gradId})`} />
      <path d="M21 67 C9 66, 3 56, 6 44 C15 48, 21 56, 21 67 Z" fill={`url(#${gradId})`} />
      <path d="M23 50 C12 46, 8 36, 13 25 C21 31, 24 40, 23 50 Z" fill={`url(#${gradId})`} />
      <path d="M29 33 C20 27, 19 16, 26 8 C32 15, 33 24, 29 33 Z" fill={`url(#${gradId})`} />
      {/* Các lá nguyệt quế trong */}
      <path d="M41 103 C38 92, 42 82, 51 77 C52 88, 48 97, 41 103 Z" fill="#F59E0B" opacity="0.92" />
      <path d="M32 88 C31 77, 36 68, 45 64 C44 74, 40 83, 32 88 Z" fill="#F59E0B" opacity="0.9" />
      <path d="M27 72 C27 61, 34 53, 43 51 C41 61, 35 68, 27 72 Z" fill="#FBBF24" opacity="0.88" />
      <path d="M26 55 C28 45, 35 38, 44 37 C41 46, 34 52, 26 55 Z" fill="#FBBF24" opacity="0.88" />
      <path d="M29 39 C33 30, 41 25, 49 26 C44 34, 37 38, 29 39 Z" fill="#FDE047" opacity="0.9" />
    </svg>
  );
}

function CornerCrimsonWaves() {
  return (
    <>
      <svg
        viewBox="0 0 120 70"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 w-24 h-14 sm:w-28 sm:h-16 select-none opacity-95"
      >
        <path d="M0 0 C22 24, 48 56, 118 70 L0 70 Z" fill="#991B1B" />
        <path d="M0 18 C24 38, 52 60, 96 70 L0 70 Z" fill="#7F1D1D" />
        <path d="M0 0 C22 24, 48 56, 118 70" stroke="#FDE047" strokeWidth="1.5" opacity="0.85" />
      </svg>
      <svg
        viewBox="0 0 120 70"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 w-24 h-14 sm:w-28 sm:h-16 select-none opacity-95 -scale-x-100"
      >
        <path d="M0 0 C22 24, 48 56, 118 70 L0 70 Z" fill="#991B1B" />
        <path d="M0 18 C24 38, 52 60, 96 70 L0 70 Z" fill="#7F1D1D" />
        <path d="M0 0 C22 24, 48 56, 118 70" stroke="#FDE047" strokeWidth="1.5" opacity="0.85" />
      </svg>
    </>
  );
}

function StarCluster({ compact = false }: { compact?: boolean }) {
  const sideSize = compact ? 'w-3 h-3' : 'w-3.5 h-3.5 sm:w-4 sm:h-4';
  const centerSize = compact ? 'w-4 h-4' : 'w-5 h-5 sm:w-5.5 sm:h-5.5';
  return (
    <div className={`relative z-20 flex items-center justify-center gap-0.5 ${compact ? '-mt-2.5' : '-mt-3'}`}>
      <Star className={`${sideSize} fill-[#F59E0B] text-[#B45309] drop-shadow-xs`} />
      <Star className={`${centerSize} fill-[#FACC15] text-[#B45309] drop-shadow-sm -translate-y-0.5`} />
      <Star className={`${sideSize} fill-[#F59E0B] text-[#B45309] drop-shadow-xs`} />
    </div>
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
          border: 'border-[#EAB308] shadow-[0_14px_34px_-10px_rgba(180,83,9,0.4)]',
          badgeClass: 'bg-[#991B1B] text-[#FEF08A] border-[#FDE047]/60',
          badgeLabel: 'Quán Quân',
          badgeIcon: <Crown className="w-3.5 h-3.5 text-[#FDE047]" />,
          rankColor: 'text-[#991B1B]',
          circleSize: 'w-20 h-20 sm:w-24 sm:h-24',
          initialsSize: 'text-xl sm:text-2xl',
        }
      : rank === 2
      ? {
          orderClass: 'order-2 md:order-1',
          border: 'border-[#F59E0B]/70 shadow-[0_10px_26px_-10px_rgba(146,64,14,0.28)]',
          badgeClass: 'bg-[#7F1D1D]/90 text-white border-[#FCD34D]/50',
          badgeLabel: 'Á Quân',
          badgeIcon: <Medal className="w-3.5 h-3.5 text-[#FDE68A]" />,
          rankColor: 'text-[#B45309]',
          circleSize: 'w-18 h-18 sm:w-20 sm:h-20',
          initialsSize: 'text-lg sm:text-xl',
        }
      : {
          orderClass: 'order-3',
          border: 'border-[#F59E0B]/70 shadow-[0_10px_26px_-10px_rgba(146,64,14,0.28)]',
          badgeClass: 'bg-[#7F1D1D]/90 text-white border-[#FCD34D]/50',
          badgeLabel: 'Quý Quân',
          badgeIcon: <Award className="w-3.5 h-3.5 text-[#FDBA74]" />,
          rankColor: 'text-[#B45309]',
          circleSize: 'w-18 h-18 sm:w-20 sm:h-20',
          initialsSize: 'text-lg sm:text-xl',
        };

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border-2 bg-[radial-gradient(ellipse_at_50%_38%,#FFFFFF_0%,#FEF9E7_42%,#FDE68A_78%,#F59E0B_100%)] ${config.border} ${config.orderClass} flex flex-col justify-between transition-transform duration-200 hover:-translate-y-1`}
    >
      {/* Dải ánh sáng vàng lấp lánh nền */}
      <div className="pointer-events-none absolute -top-10 -left-10 w-32 h-32 rounded-full bg-white/60 blur-2xl" />
      <div className="pointer-events-none absolute -top-10 -right-10 w-32 h-32 rounded-full bg-white/60 blur-2xl" />
      <CornerCrimsonWaves />

      {/* Hàng trên: Huy hiệu danh hiệu & số thứ hạng */}
      <div className="relative z-10 flex items-center justify-between px-4 pt-3.5">
        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border shadow-xs ${config.badgeClass}`}>
          {config.badgeIcon}
          {config.badgeLabel}
        </span>
        <span className={`text-xl font-black tabular-nums leading-none ${config.rankColor}`}>
          #{rank}
        </span>
      </div>

      {/* Trung tâm: Vòng nguyệt quế vàng + Avatar tròn (hoặc NMK) + 3 ngôi sao + Họ tên đỏ */}
      <div className="relative z-10 flex flex-col items-center px-3 pt-2 pb-3 text-center">
        {rank === 1 && (
          <Crown className="w-6 h-6 text-[#B45309] fill-[#FACC15] drop-shadow-xs mb-0.5" />
        )}

        <div className="flex items-center justify-center gap-0.5">
          <GoldLaurelWreath side="left" />

          <div
            className={`${config.circleSize} rounded-full ring-[3px] ring-[#F59E0B] shadow-[0_6px_18px_rgba(146,64,14,0.3)] overflow-hidden flex items-center justify-center shrink-0 relative z-10 ${
              showAvatar ? 'bg-white' : 'bg-gradient-to-br from-[#FFFBEB] via-[#FEF3C7] to-[#FDE68A] text-[#991B1B]'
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

          <GoldLaurelWreath side="right" />
        </div>

        <StarCluster />

        <h4 className="text-sm sm:text-base font-black uppercase tracking-tight text-[#991B1B] mt-1.5 mb-0 px-2 leading-snug drop-shadow-[0_1px_0_rgba(255,255,255,0.8)]">
          {student.fullName}
        </h4>
        <p className="text-[11px] font-semibold text-[#78350F] mt-0.5 mb-0">
          Lớp {student.className}
          {student.mshs ? ` • ${student.mshs}` : ''}
        </p>
      </div>

      {/* Dải chỉ số phía dưới trên nền đỏ đô sang trọng */}
      <div className="relative z-10 grid grid-cols-3 divide-x divide-[#FDE68A]/25 border-t border-[#FDE68A]/45 bg-[#7F1D1D]/92 backdrop-blur-xs py-2 px-2 text-center text-white">
        <div>
          <span className="block text-[9px] font-semibold text-[#FDE68A]/90 uppercase tracking-wider">Điểm TB</span>
          <span className="text-sm sm:text-base font-extrabold tabular-nums text-[#FDE047]">
            {student.avgScore}
          </span>
        </div>
        <div>
          <span className="block text-[9px] font-semibold text-[#FDE68A]/90 uppercase tracking-wider">Cao nhất</span>
          <span className="text-sm sm:text-base font-extrabold tabular-nums text-[#86EFAC]">
            {student.maxScore}
          </span>
        </div>
        <div>
          <span className="block text-[9px] font-semibold text-[#FDE68A]/90 uppercase tracking-wider">Đã nộp</span>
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
    <div className="relative overflow-hidden rounded-2xl border border-[#F59E0B]/70 bg-[radial-gradient(ellipse_at_50%_38%,#FFFFFF_0%,#FEF9E7_45%,#FDE68A_84%,#F59E0B_100%)] shadow-[0_8px_22px_-10px_rgba(146,64,14,0.3)] flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#B45309]">
      <CornerCrimsonWaves />

      {/* Hàng trên */}
      <div className="relative z-10 flex items-center justify-between px-3.5 pt-3">
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#991B1B]/90 text-[#FEF08A] border border-[#FDE047]/45">
          Vinh danh
        </span>
        <span className="text-base font-black tabular-nums text-[#991B1B] leading-none">
          #{rank}
        </span>
      </div>

      {/* Vòng nguyệt quế vàng + Avatar (hoặc NMK) + Sao + Họ tên đỏ */}
      <div className="relative z-10 flex flex-col items-center px-2.5 pt-1.5 pb-2.5 text-center">
        <div className="flex items-center justify-center gap-0.5">
          <GoldLaurelWreath side="left" sizeClass="w-7 h-16" />

          <div
            className={`w-14 h-14 rounded-full ring-2 ring-[#F59E0B] shadow-[0_4px_12px_rgba(146,64,14,0.28)] overflow-hidden flex items-center justify-center shrink-0 relative z-10 ${
              showAvatar ? 'bg-white' : 'bg-gradient-to-br from-[#FFFBEB] via-[#FEF3C7] to-[#FDE68A] text-[#991B1B]'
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

          <GoldLaurelWreath side="right" sizeClass="w-7 h-16" />
        </div>

        <StarCluster compact />

        <h4 className="text-xs font-black uppercase tracking-tight text-[#991B1B] mt-1 mb-0 px-1 truncate max-w-full drop-shadow-[0_1px_0_rgba(255,255,255,0.8)]">
          {student.fullName}
        </h4>
        <p className="text-[10px] font-semibold text-[#78350F] mt-0.5 mb-0 truncate max-w-full">
          Lớp {student.className}
          {student.mshs ? ` • ${student.mshs}` : ''}
        </p>
      </div>

      {/* Dải chỉ số nền đỏ đô */}
      <div className="relative z-10 border-t border-[#FDE68A]/45 bg-[#7F1D1D]/92 backdrop-blur-xs text-white">
        <div className="grid grid-cols-3 divide-x divide-[#FDE68A]/25 py-2 px-1 text-center">
          <div>
            <span className="block text-[8px] font-semibold text-[#FDE68A]/90 uppercase">Điểm TB</span>
            <span className="text-xs font-extrabold tabular-nums text-[#FDE047]">{student.avgScore}</span>
          </div>
          <div>
            <span className="block text-[8px] font-semibold text-[#FDE68A]/90 uppercase">Cao nhất</span>
            <span className="text-xs font-extrabold tabular-nums text-[#86EFAC]">{student.maxScore}</span>
          </div>
          <div>
            <span className="block text-[8px] font-semibold text-[#FDE68A]/90 uppercase">Đã nộp</span>
            <span className="text-xs font-extrabold tabular-nums text-white">{student.examCount} đề</span>
          </div>
        </div>
        {onSelect && (
          <button
            type="button"
            onClick={() => onSelect(student.studentId)}
            className="w-full py-1.5 border-t border-[#FDE68A]/25 text-[11px] font-bold text-[#FEF08A] hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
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
