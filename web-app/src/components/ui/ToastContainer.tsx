import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useToast, type ToastTone } from '../../store/ToastContext';

const TONE_META: Record<ToastTone, { icon: typeof Info; cls: string }> = {
  success: { icon: CheckCircle2, cls: 'bg-emerald-900 text-white' },
  error: { icon: AlertCircle, cls: 'bg-rose-700 text-white' },
  warning: { icon: AlertTriangle, cls: 'bg-amber-600 text-white' },
  info: { icon: Info, cls: 'bg-[#12101a] text-white' },
};

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-20 right-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5 sm:bottom-6 sm:right-6"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const { icon: Icon, cls } = TONE_META[toast.tone];
        return (
          <div
            key={toast.id}
            className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium shadow-xl animate-fade-in ${cls}`}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="flex-1 leading-snug">{toast.title}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-full p-0.5 opacity-80 hover:opacity-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
