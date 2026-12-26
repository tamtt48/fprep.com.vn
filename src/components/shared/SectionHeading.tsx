import React from 'react';

interface SectionHeadingProps {
  badge?: string;
  badgeIcon?: React.ReactNode;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}

export default function SectionHeading({
  badge,
  badgeIcon,
  title,
  subtitle,
  action
}: SectionHeadingProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 mb-4 border-b border-[#E5E7EB] dark:border-[#1B317A]">
      <div className="space-y-0.5">
        {badge && (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0F3D9E] dark:text-cyan-400 font-body">
            {badgeIcon} {badge}
          </span>
        )}
        <h2 className="text-lg sm:text-xl font-bold font-heading text-[#0F172A] dark:text-white tracking-tight m-0">
          {title}
        </h2>
        {subtitle && (
          <p className="text-xs text-[#64748B] dark:text-slate-400 font-normal font-body m-0">
            {subtitle}
          </p>
        )}
      </div>
      {action && (
        <div className="shrink-0 self-start sm:self-auto">
          {action}
        </div>
      )}
    </div>
  );
}
