import React from 'react';
import { X, Info, CheckCircle, AlertTriangle, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ToastMessage } from '@/types/simulation';

interface InfoToastProps {
  toast: ToastMessage;
  onClose: () => void;
}

const typeConfig = {
  info: {
    icon: Info,
    bgColor: 'bg-cyan-500/20',
    borderColor: 'border-cyan-500/50',
    textColor: 'text-cyan-300',
    iconColor: 'text-cyan-400',
  },
  success: {
    icon: CheckCircle,
    bgColor: 'bg-emerald-500/20',
    borderColor: 'border-emerald-500/50',
    textColor: 'text-emerald-300',
    iconColor: 'text-emerald-400',
  },
  warning: {
    icon: AlertTriangle,
    bgColor: 'bg-orange-500/20',
    borderColor: 'border-orange-500/50',
    textColor: 'text-orange-300',
    iconColor: 'text-orange-400',
  },
  error: {
    icon: XCircle,
    bgColor: 'bg-red-500/20',
    borderColor: 'border-red-500/50',
    textColor: 'text-red-300',
    iconColor: 'text-red-400',
  },
};

export const InfoToast: React.FC<InfoToastProps> = ({ toast, onClose }) => {
  const config = typeConfig[toast.type];
  const Icon = config.icon;

  return (
    <div
      className={cn(
        'flex items-center gap-3 px-4 py-3 rounded-lg border backdrop-blur-sm',
        'shadow-lg animate-slide-in',
        config.bgColor,
        config.borderColor
      )}
      style={{
        animation: 'slideIn 0.3s ease-out',
      }}
    >
      <Icon size={20} className={config.iconColor} />
      <span className={cn('flex-1 text-sm font-medium', config.textColor)}>
        {toast.message}
      </span>
      <button
        onClick={onClose}
        className="p-1 hover:bg-white/10 rounded transition-colors"
      >
        <X size={16} className="text-slate-400" />
      </button>
    </div>
  );
};

interface ToastContainerProps {
  toasts: ToastMessage[];
  onRemove: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({
  toasts,
  onRemove,
}) => {
  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-md">
      {toasts.map((toast) => (
        <InfoToast
          key={toast.id}
          toast={toast}
          onClose={() => onRemove(toast.id)}
        />
      ))}
      <style>{`
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateX(100%);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
      `}</style>
    </div>
  );
};
