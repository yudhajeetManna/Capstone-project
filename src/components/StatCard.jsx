import { useGsapCounter } from '../hooks/useGsapReveal';

export default function StatCard({
  title,
  value,
  subtitle,
  badge,
  icon: Icon,
  accentColor = 'navy',
  progressPercent,
}) {
  const counterRef = useGsapCounter(value, 1.0);
  const accentMap = {
    navy:    {
      icon: 'bg-[#EAF3FA] text-[#123B63]',
      bar: 'bg-[#123B63]',
      border: 'border-t-[#123B63]',
      valueColor: 'text-[#123B63]',
    },
    teal:    {
      icon: 'bg-[#E8F5E9] text-[#138808]',
      bar: 'bg-[#138808]',
      border: 'border-t-[#138808]',
      valueColor: 'text-[#138808]',
    },
    orange:  {
      icon: 'bg-[#FEF3E7] text-[#D97320]',
      bar: 'bg-[#F28C28]',
      border: 'border-t-[#F28C28]',
      valueColor: 'text-[#D97320]',
    },
    success: {
      icon: 'bg-[#E8F5E9] text-[#138808]',
      bar: 'bg-[#138808]',
      border: 'border-t-[#138808]',
      valueColor: 'text-[#138808]',
    },
    blue: {
      icon: 'bg-[#EAF3FA] text-[#1B5E91]',
      bar: 'bg-[#1B5E91]',
      border: 'border-t-[#1B5E91]',
      valueColor: 'text-[#1B5E91]',
    },
  };

  const accent = accentMap[accentColor] || accentMap.navy;

  return (
    <div
      className={`gov-card flex flex-col justify-between border-t-4 ${accent.border} p-5 transition-shadow duration-200 hover:shadow-card-hover`}
    >
      {/* Top row: title + icon */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#64748B]">
            {title}
          </p>
          <p
            ref={counterRef}
            className={`mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl ${accent.valueColor}`}
          >
            {value}
          </p>
        </div>
        {Icon && (
          <div className={`shrink-0 rounded-gov-lg p-2.5 ${accent.icon}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>

      {/* Progress Bar */}
      {typeof progressPercent === 'number' && (
        <div className="mt-3">
          <div className="gov-progress-bar">
            <div
              className={`h-full rounded-full transition-all duration-700 ease-out ${accent.bar}`}
              style={{ width: `${Math.min(100, Math.max(0, progressPercent))}%` }}
            />
          </div>
        </div>
      )}

      {/* Bottom row: subtitle + badge */}
      <div className="mt-3 flex items-center justify-between gap-2">
        {subtitle && (
          <p className="text-xs leading-snug text-[#64748B]">{subtitle}</p>
        )}
        {badge && (
          <span className="inline-flex shrink-0 items-center rounded-gov bg-[#F5F7FA] px-2 py-0.5 text-[11px] font-semibold text-[#64748B] border border-[#DCE3EA]">
            {badge}
          </span>
        )}
      </div>
    </div>
  );
}
