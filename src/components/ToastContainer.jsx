import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';

const STYLES = {
  success: {
    wrap: 'bg-[#4A2518] text-white border-[#4A2518]',
    icon: CheckCircle2,
    iconColor: 'text-emerald-300',
  },
  warning: {
    wrap: 'bg-amber-50 text-[#4A2518] border-amber-200',
    icon: AlertTriangle,
    iconColor: 'text-amber-600',
  },
  error: {
    wrap: 'bg-rose-50 text-rose-900 border-rose-200',
    icon: XCircle,
    iconColor: 'text-rose-600',
  },
  info: {
    wrap: 'bg-white text-[#4A2518] border-[#F3DFDD]',
    icon: Info,
    iconColor: 'text-[#E08A87]',
  },
};

export default function ToastContainer({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div className="fixed top-4 right-4 left-4 sm:left-auto sm:w-96 z-[120] flex flex-col gap-2.5 pointer-events-none">
      {toasts.map((toast) => {
        const cfg = STYLES[toast.type] || STYLES.info;
        const Icon = cfg.icon;
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3.5 shadow-float animate-scale-in ${cfg.wrap}`}
          >
            <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${cfg.iconColor}`} />
            <p className="text-sm font-medium leading-snug flex-1">{toast.message}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="opacity-70 hover:opacity-100 transition-opacity p-0.5"
              aria-label="Fechar aviso"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
