import { cn } from '../lib/utils.ts';

interface LogoProps {
  className?: string;
  compact?: boolean;
  dark?: boolean;
}

export function CohortIQLogo({ className, compact = false, dark = false }: LogoProps) {
  return (
    <div className={cn('flex items-center gap-2.5 shrink-0 select-none', className)}>
      <svg
        width="30"
        height="30"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="32"
          height="32"
          rx="8"
          fill={dark ? '#4F46E5' : '#0F172A'}
        />
        <rect x="7" y="18" width="4.2" height="7" rx="1.2" fill="#818CF8" />
        <rect x="13.9" y="12.5" width="4.2" height="12.5" rx="1.2" fill="#FFFFFF" />
        <rect x="20.8" y="7" width="4.2" height="18" rx="1.2" fill={dark ? '#E0E7FF' : '#6366F1'} />
      </svg>
      {!compact && (
        <span
          className={cn(
            'text-[17px] font-bold tracking-tight whitespace-nowrap shrink-0',
            dark ? 'text-white' : 'text-[#0F172A]'
          )}
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Cohort IQ
        </span>
      )}
    </div>
  );
}
