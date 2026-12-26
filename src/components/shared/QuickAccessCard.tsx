import React from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

interface QuickAccessCardProps {
  title: string;
  desc: string;
  icon: React.ReactNode;
  href: string;
  badge?: string;
  accent?: 'blue' | 'navy' | 'electric' | 'cyan' | 'green' | 'orange';
}

export default function QuickAccessCard({
  title,
  desc,
  icon,
  href,
  badge,
  accent = 'blue'
}: QuickAccessCardProps) {
  const accentMap = {
    electric: 'group-hover:text-[#0B4EC2] dark:group-hover:text-cyan-300 group-hover:bg-[#EEF4FF] dark:group-hover:bg-[#1746D1]/25 group-hover:border-[#BFDBFE] dark:group-hover:border-cyan-400/35',
    cyan: 'group-hover:text-[#0369A1] dark:group-hover:text-cyan-300 group-hover:bg-[#F0F9FF] dark:group-hover:bg-cyan-500/20 group-hover:border-[#BAE6FD] dark:group-hover:border-cyan-400/35',
    green: 'group-hover:text-[#047857] dark:group-hover:text-emerald-300 group-hover:bg-[#ECFDF5] dark:group-hover:bg-emerald-500/20 group-hover:border-[#A7F3D0] dark:group-hover:border-emerald-400/35',
    orange: 'group-hover:text-[#B45309] dark:group-hover:text-amber-300 group-hover:bg-[#FFFBEB] dark:group-hover:bg-amber-500/20 group-hover:border-[#FDE68A] dark:group-hover:border-amber-400/35',
    navy: 'group-hover:text-[#0B1B55] dark:group-hover:text-blue-200 group-hover:bg-[#EEF2F7] dark:group-hover:bg-blue-500/20 group-hover:border-[#CBD5E1] dark:group-hover:border-blue-400/35',
    blue: 'group-hover:text-[#1746D1] dark:group-hover:text-blue-300 group-hover:bg-[#EEF4FF] dark:group-hover:bg-[#1746D1]/25 group-hover:border-[#BFDBFE] dark:group-hover:border-blue-400/35',
  };

  const iconHover = accentMap[accent] || accentMap.blue;

  return (
    <Link
      href={href}
      className="group relative flex flex-col justify-between gap-4 rounded-xl bg-white dark:bg-[#0B1B55]/85 border border-[#E5E7EB] dark:border-[#1B317A] p-4 sm:p-5 transition-all duration-150 hover:border-[#0F3D9E]/45 dark:hover:border-cyan-400/50 hover:shadow-[0_4px_14px_-4px_rgba(15,23,42,0.08)] dark:hover:shadow-[0_6px_20px_-4px_rgba(0,0,0,0.45)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className={`w-9 h-9 rounded-lg border border-[#E5E7EB] dark:border-[#1E357E] bg-[#F8FAFC] dark:bg-[#0D2063]/80 text-[#334155] dark:text-slate-200 flex items-center justify-center shrink-0 transition-colors duration-150 ${iconHover}`}>
          {icon}
        </div>
        {badge && (
          <span className="text-[11px] font-semibold tabular-nums text-[#64748B] dark:text-slate-400 pt-1 shrink-0">
            {badge}
          </span>
        )}
      </div>

      <div className="space-y-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-[15px] font-bold font-heading text-[#0F172A] dark:text-white tracking-tight truncate m-0 group-hover:text-[#0F3D9E] dark:group-hover:text-cyan-300 transition-colors">
            {title}
          </h4>
          <ArrowUpRight className="w-4 h-4 text-[#94A3B8] dark:text-slate-500 shrink-0 transition-all duration-150 group-hover:text-[#0F3D9E] dark:group-hover:text-cyan-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </div>
        <p className="text-xs text-[#64748B] dark:text-slate-400 leading-relaxed line-clamp-2 m-0">
          {desc}
        </p>
      </div>
    </Link>
  );
}
