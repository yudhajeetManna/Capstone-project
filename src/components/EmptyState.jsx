import { FolderSearch } from 'lucide-react';

export function SchemeSkeletonGrid({ count = 4 }) {
  return (
    <div className="grid gap-5 md:grid-cols-2" aria-label="Loading schemes">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="gov-card animate-pulse space-y-4 p-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="h-5 w-2/3 rounded bg-slate-200" />
            <div className="h-6 w-20 rounded bg-slate-200" />
          </div>
          <div className="h-3.5 w-1/2 rounded bg-slate-200" />
          <div className="space-y-2">
            <div className="h-3 w-full rounded bg-slate-100" />
            <div className="h-3 w-5/6 rounded bg-slate-100" />
          </div>
          <div className="flex gap-2 pt-2">
            <div className="h-9 flex-1 rounded bg-slate-200" />
            <div className="h-9 w-24 rounded bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function EmptyState({
  icon: Icon = FolderSearch,
  title = 'No matching schemes found',
  description = 'Try clearing one or more filters or broadening your search query.',
  actionLabel,
  onAction,
}) {
  return (
    <div className="gov-card flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-4 rounded bg-[#EAF3FA] p-4 text-[#1B5E91]">
        <Icon className="h-8 w-8" />
      </div>
      <h3 className="text-lg font-semibold text-[#123B63]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#64748B]">{description}</p>
      {actionLabel && onAction && (
        <button type="button" onClick={onAction} className="btn-gov-primary mt-5">
          {actionLabel}
        </button>
      )}
    </div>
  );
}
