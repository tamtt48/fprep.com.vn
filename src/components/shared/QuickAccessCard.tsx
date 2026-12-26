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
  const palette = {
    blue: {
      topBar: 'bg-gradient-to-r from-[#1746D1] to-[#2563EB]',
      iconBox: 'bg-gradient-to-br from-[#1746D1] to-[#2563EB] text-white shadow-[0_6px_14px_-4px_rgba(23,70,209,0.55)]',
      meta: 'bg-[#EFF6FF] dark:bg-[#1746D1]/25 text-[#1746D1] dark:text-blue-200 border-[#BFDBFE] dark:border-blue-500/35',
      titleHover: 'group-hover:text-[#1746D1] dark:group-hover:text-blue-300',
      borderHover: 'hover:border-[#2563EB]/60 dark:hover:border-blue-400/60',
      arrowHover: 'group-hover:text-[#1746D1] dark:group-hover:text-blue-300',
      cta: 'text-[#1746D1] dark:text-blue-300',
    },
    green: {
      topBar: 'bg-gradient-to-r from-[#059669] to-[#10B981]',
      iconBox: 'bg-gradient-to-br from-[#059669] to-[#10B981] text-white shadow-[0_6px_14px_-4px_rgba(5,150,105,0.5)]',
      meta: 'bg-[#ECFDF5] dark:bg-emerald-500/20 text-[#047857] dark:text-emerald-200 border-[#A7F3D0] dark:border-emerald-500/35',
      titleHover: 'group-hover:text-[#047857] dark:group-hover:text-emerald-300',
      borderHover: 'hover:border-[#10B981]/65 dark:hover:border-emerald-400/60',
      arrowHover: 'group-hover:text-[#059669] dark:group-hover:text-emerald-300',
      cta: 'text-[#059669] dark:text-emerald-300',
    },
    orange: {
      topBar: 'bg-gradient-to-r from-[#EA580C] to-[#F59E0B]',
      iconBox: 'bg-gradient-to-br from-[#EA580C] to-[#F59E0B] text-white shadow-[0_6px_14px_-4px_rgba(234,88,12,0.5)]',
      meta: 'bg-[#FFF7ED] dark:bg-amber-500/20 text-[#C2410C] dark:text-amber-200 border-[#FED7AA] dark:border-amber-500/35',
      titleHover: 'group-hover:text-[#C2410C] dark:group-hover:text-amber-300',
      borderHover: 'hover:border-[#F59E0B]/70 dark:hover:border-amber-400/60',
      arrowHover: 'group-hover:text-[#EA580C] dark:group-hover:text-amber-300',
      cta: 'text-[#C2410C] dark:text-amber-300',
    },
    electric: {
      topBar: 'bg-gradient-to-r from-[#0284C7] to-[#06B6D4]',
      iconBox: 'bg-gradient-to-br from-[#0284C7] to-[#06B6D4] text-white shadow-[0_6px_14px_-4px_rgba(2,132,199,0.5)]',
      meta: 'bg-[#F0F9FF] dark:bg-cyan-500/20 text-[#0369A1] dark:text-cyan-200 border-[#BAE6FD] dark:border-cyan-500/35',
      titleHover: 'group-hover:text-[#0369A1] dark:group-hover:text-cyan-300',
      borderHover: 'hover:border-[#06B6D4]/65 dark:hover:border-cyan-400/60',
      arrowHover: 'group-hover:text-[#0284C7] dark:group-hover:text-cyan-300',
      cta: 'text-[#0369A1] dark:text-cyan-300',
    },
    cyan: {
      topBar: 'bg-gradient-to-r from-[#0891B2] to-[#22D3EE]',
      iconBox: 'bg-gradient-to-br from-[#0891B2] to-[#22D3EE] text-white shadow-[0_6px_14px_-4px_rgba(8,145,178,0.45)]',
      meta: 'bg-[#ECFEFF] dark:bg-cyan-500/20 text-[#0E7490] dark:text-cyan-200 border-[#A5F3FC] dark:border-cyan-500/35',
      titleHover: 'group-hover:text-[#0E7490] dark:group-hover:text-cyan-300',
      borderHover: 'hover:border-[#22D3EE]/70 dark:hover:border-cyan-400/60',
      arrowHover: 'group-hover:text-[#0891B2] dark:group-hover:text-cyan-300',
      cta: 'text-[#0E7490] dark:text-cyan-300',
    },
    navy: {
      topBar: 'bg-gradient-to-r from-[#3730A3] to-[#6366F1]',
      iconBox: 'bg-gradient-to-br from-[#3730A3] to-[#6366F1] text-white shadow-[0_6px_14px_-4px_rgba(79,70,229,0.5)]',
      meta: 'bg-[#EEF2FF] dark:bg-indigo-500/20 text-[#4338CA] dark:text-indigo-200 border-[#C7D2FE] dark:border-indigo-500/35',
      titleHover: 'group-hover:text-[#4338CA] dark:group-hover:text-indigo-300',
      borderHover: 'hover:border-[#6366F1]/65 dark:hover:border-indigo-400/60',
      arrowHover: 'group-hover:text-[#4338CA] dark:group-hover:text-indigo-300',
      cta: 'text-[#4338CA] dark:text-indigo-300',
    },
  };

  const p = palette[accent] || palette.blue;

  return (
    <Link
      href={href}
      className={`group relative overflow-hidden flex flex-col justify-between rounded-xl bg-white dark:bg-[#0B1B55]/90 border border-[#E2E8F0] dark:border-[#1B317A] shadow-[0_2px_10px_-3px_rgba(15,23,42,0.07)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_24px_-8px_rgba(15,23,42,0.14)] dark:hover:shadow-[0_12px_28px_-8px_rgba(0,0,0,0.5)] ${p.borderHover}`}
    >
      {/* Dải màu nhấn sắc nét phía trên */}
      <div className={`h-[3px] w-full ${p.topBar}`} />

      <div className="p-4 sm:p-5 flex flex-col justify-between gap-4 flex-1">
        <div className="flex items-start gap-3.5">
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${p.iconBox}`}>
            {icon}
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-start justify-between gap-2">
              <h4 className={`text-[15px] font-bold font-heading text-[#0F172A] dark:text-white leading-snug tracking-tight m-0 transition-colors ${p.titleHover}`}>
                {title}
              </h4>
              {badge && (
                <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold tabular-nums whitespace-nowrap shrink-0 ${p.meta}`}>
                  {badge}
                </span>
              )}
            </div>
            <p className="text-xs text-[#475569] dark:text-slate-300 leading-relaxed line-clamp-2 m-0">
              {desc}
            </p>
          </div>
        </div>

        <div className="pt-2.5 border-t border-[#F1F5F9] dark:border-[#1B317A] flex items-center justify-between text-xs font-semibold">
          <span className={`transition-colors ${p.cta}`}>Mở thư mục</span>
          <ArrowUpRight className={`w-4 h-4 text-[#94A3B8] dark:text-slate-400 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${p.arrowHover}`} />
        </div>
      </div>
    </Link>
  );
}
