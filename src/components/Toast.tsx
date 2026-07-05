import { useEffect, useState } from 'react';
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react';
import type { ToastMessage } from '../types';

interface ToastItemProps {
  toast: ToastMessage;
  onRemove: (id: string) => void;
}

const TOAST_CONFIG = {
  success: {
    icon: CheckCircle,
    bg: 'bg-secondary-50 border-secondary-200',
    icon_color: 'text-secondary-500',
    text: 'text-secondary-800',
  },
  error: {
    icon: XCircle,
    bg: 'bg-danger-50 border-danger-200',
    icon_color: 'text-danger-500',
    text: 'text-danger-800',
  },
  warning: {
    icon: AlertTriangle,
    bg: 'bg-warning-50 border-warning-100',
    icon_color: 'text-warning-600',
    text: 'text-slate-800',
  },
  info: {
    icon: Info,
    bg: 'bg-primary-50 border-primary-200',
    icon_color: 'text-primary-600',
    text: 'text-primary-800',
  },
};

function ToastItem({ toast, onRemove }: ToastItemProps) {
  const [visible, setVisible] = useState(false);
  const config = TOAST_CONFIG[toast.type];
  const Icon = config.icon;

  useEffect(() => {
    setTimeout(() => setVisible(true), 10);
  }, []);

  return (
    <div
      className={[
        'flex items-start gap-3 p-4 rounded-card border shadow-card max-w-sm w-full',
        'transition-all duration-300',
        config.bg,
        visible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0',
      ].join(' ')}
    >
      <Icon size={18} className={`${config.icon_color} shrink-0 mt-0.5`} />
      <p className={`text-sm font-medium flex-1 ${config.text}`}>{toast.message}</p>
      <button
        onClick={() => onRemove(toast.id)}
        className="text-slate-400 hover:text-slate-600 transition-colors shrink-0"
      >
        <X size={16} />
      </button>
    </div>
  );
}

interface ToastContainerProps {
  toasts: ToastMessage[];
  onRemove: (id: string) => void;
}

export default function ToastContainer({ toasts, onRemove }: ToastContainerProps) {
  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2">
      {toasts.map(toast => (
        <ToastItem key={toast.id} toast={toast} onRemove={onRemove} />
      ))}
    </div>
  );
}
