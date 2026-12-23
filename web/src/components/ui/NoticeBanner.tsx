import { AlertCircle, CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import type { ReactNode } from 'react';

type BannerTone = 'info' | 'warning' | 'error' | 'success';

interface NoticeBannerProps {
  tone?: BannerTone;
  title?: string;
  children: ReactNode;
  className?: string;
}

const STYLES: Record<BannerTone, { box: string; icon: typeof Info; iconColor: string }> = {
  info: {
    box: 'bg-[#fff0f7] border-[#f0bdd6] text-[#55224b]',
    icon: Info,
    iconColor: 'text-[#6e2961]',
  },
  warning: {
    box: 'bg-amber-50 border-amber-200 text-amber-950',
    icon: ShieldAlert,
    iconColor: 'text-amber-700',
  },
  error: {
    box: 'bg-rose-50 border-rose-200 text-rose-900',
    icon: AlertCircle,
    iconColor: 'text-rose-600',
  },
  success: {
    box: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    icon: CheckCircle2,
    iconColor: 'text-emerald-600',
  },
};

export function NoticeBanner({ tone = 'info', title, children, className = '' }: NoticeBannerProps) {
  const { box, icon: Icon, iconColor } = STYLES[tone];

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm ${box} ${className}`}
    >
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} aria-hidden="true" />
      <div className="min-w-0 flex-1 leading-relaxed">
        {title && <p className="font-semibold">{title}</p>}
        <div className={title ? 'mt-0.5 text-xs sm:text-sm opacity-90' : 'text-xs sm:text-sm'}>{children}</div>
      </div>
    </div>
  );
}
