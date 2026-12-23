import { normalizeStatus } from '../../utils/formatting';

interface StatusBadgeProps {
  status: string;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const normalized = normalizeStatus(status);

  const classes =
    normalized === 'completed'
      ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
      : normalized === 'upcoming'
        ? 'bg-amber-100 text-amber-900 border-amber-200'
        : normalized === 'cancelled'
          ? 'bg-rose-100 text-rose-800 border-rose-200'
          : 'bg-slate-100 text-slate-700 border-slate-200';

  const label = status.trim() ? status.trim().charAt(0).toUpperCase() + status.trim().slice(1) : 'Unknown';

  return (
    <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${classes}`}>
      {label}
    </span>
  );
}
