import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

const STYLE_MAP = {
  success: {
    bar: 'bg-[#138808]',
    icon: <CheckCircle2 className="h-5 w-5 text-[#138808]" />,
    container: 'border-[#DCE3EA] bg-white text-[#243447]',
  },
  error: {
    bar: 'bg-red-600',
    icon: <AlertCircle className="h-5 w-5 text-red-600" />,
    container: 'border-[#DCE3EA] bg-white text-[#243447]',
  },
  info: {
    bar: 'bg-[#1B5E91]',
    icon: <Info className="h-5 w-5 text-[#1B5E91]" />,
    container: 'border-[#DCE3EA] bg-white text-[#243447]',
  },
};

export default function ToastContainer() {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const cfg = STYLE_MAP[toast.type] || STYLE_MAP.info;
        return (
          <div
            key={toast.id}
            className={`flex overflow-hidden rounded border shadow-lg transition-all ${cfg.container}`}
            role="status"
          >
            {/* Left color bar */}
            <div className={`w-1 shrink-0 ${cfg.bar}`} />
            <div className="flex flex-1 items-start gap-3 p-3.5">
              <div className="mt-0.5 shrink-0">{cfg.icon}</div>
              <p className="flex-1 text-sm font-medium leading-snug">{toast.message}</p>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="rounded p-1 text-[#64748B] hover:bg-[#F5F7FA] hover:text-[#243447]"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
