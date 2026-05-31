import React from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ToolButtonProps {
  icon: LucideIcon;
  label: string;
  onClick?: () => void;
  active?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'warning';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const ToolButton: React.FC<ToolButtonProps> = ({
  icon: Icon,
  label,
  onClick,
  active = false,
  disabled = false,
  variant = 'secondary',
  size = 'md',
  className,
}) => {
  const variantClasses = {
    primary:
      'bg-cyan-600 hover:bg-cyan-500 text-white border-cyan-400 shadow-cyan-500/30',
    secondary:
      'bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 border-slate-600 shadow-slate-900/30',
    danger:
      'bg-red-600 hover:bg-red-500 text-white border-red-400 shadow-red-500/30',
    success:
      'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400 shadow-emerald-500/30',
    warning:
      'bg-orange-600 hover:bg-orange-500 text-white border-orange-400 shadow-orange-500/30',
  };

  const sizeClasses = {
    sm: 'p-2 text-xs',
    md: 'p-3 text-sm',
    lg: 'p-4 text-base',
  };

  const activeClasses = active
    ? 'ring-2 ring-cyan-400 ring-offset-2 ring-offset-slate-900 shadow-lg'
    : '';

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'flex flex-col items-center justify-center gap-1 rounded-lg border',
        'transition-all duration-200 shadow-md',
        'hover:shadow-lg hover:scale-105 active:scale-95',
        'disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100',
        variantClasses[variant],
        sizeClasses[size],
        activeClasses,
        className
      )}
      title={label}
    >
      <Icon size={size === 'sm' ? 16 : size === 'md' ? 20 : 24} />
      <span className="font-medium tracking-wide">{label}</span>
    </button>
  );
};
