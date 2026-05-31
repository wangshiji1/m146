import React, { useState } from 'react';
import { ChevronRight, ChevronDown, Box, CheckCircle2, Circle, Loader } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Part } from '@/types/simulation';

interface PartTreeNodeProps {
  part: Part;
  parts: Part[];
  level?: number;
  onSelect: (partId: string) => void;
  onDisassemble?: (partId: string) => void;
  onAssemble?: (partId: string) => void;
  selectedPartId: string | null;
}

const statusConfig = {
  assembled: {
    icon: CheckCircle2,
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-500/10',
    label: '已组装',
  },
  disassembling: {
    icon: Loader,
    color: 'text-orange-400',
    bgColor: 'bg-orange-500/10',
    label: '拆解中',
  },
  disassembled: {
    icon: Circle,
    color: 'text-slate-400',
    bgColor: 'bg-slate-500/10',
    label: '已拆解',
  },
  assembling: {
    icon: Loader,
    color: 'text-cyan-400',
    bgColor: 'bg-cyan-500/10',
    label: '组装中',
  },
};

export const PartTreeNode: React.FC<PartTreeNodeProps> = ({
  part,
  parts,
  level = 0,
  onSelect,
  onDisassemble,
  onAssemble,
  selectedPartId,
}) => {
  const [isExpanded, setIsExpanded] = useState(level < 1);
  const hasChildren = part.children.length > 0;
  const children = parts.filter((p) => part.children.includes(p.id));
  const status = statusConfig[part.status];
  const StatusIcon = status.icon;
  const isSelected = selectedPartId === part.id;
  const isAnimating = part.status === 'disassembling' || part.status === 'assembling';

  return (
    <div>
      <div
        className={cn(
          'flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer transition-all duration-200',
          'hover:bg-slate-700/50 border border-transparent',
          isSelected && 'bg-cyan-500/20 border-cyan-500/50',
          part.isHighlighted && 'bg-amber-500/20 border-amber-500/50'
        )}
        style={{ marginLeft: `${level * 16}px` }}
        onClick={() => onSelect(part.id)}
      >
        {hasChildren ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsExpanded(!isExpanded);
            }}
            className="p-0.5 hover:bg-slate-600 rounded transition-colors"
          >
            {isExpanded ? (
              <ChevronDown size={14} className="text-slate-400" />
            ) : (
              <ChevronRight size={14} className="text-slate-400" />
            )}
          </button>
        ) : (
          <span className="w-5" />
        )}

        <Box size={16} className="text-slate-300" />

        <span className="flex-1 text-sm font-medium text-slate-200 truncate">
          {part.name}
        </span>

        <div
          className={cn(
            'flex items-center gap-1 px-2 py-0.5 rounded text-xs',
            status.bgColor,
            status.color
          )}
        >
          <StatusIcon size={12} className={isAnimating ? 'animate-spin' : ''} />
          <span>{status.label}</span>
        </div>

        {part.status === 'assembled' && onDisassemble && !hasChildren && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDisassemble(part.id);
            }}
            className="px-2 py-1 text-xs bg-orange-600 hover:bg-orange-500 text-white rounded transition-colors"
          >
            拆解
          </button>
        )}

        {part.status === 'disassembled' && onAssemble && !hasChildren && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onAssemble(part.id);
            }}
            className="px-2 py-1 text-xs bg-emerald-600 hover:bg-emerald-500 text-white rounded transition-colors"
          >
            组装
          </button>
        )}
      </div>

      {hasChildren && isExpanded && (
        <div className="mt-0.5">
          {children.map((child) => (
            <PartTreeNode
              key={child.id}
              part={child}
              parts={parts}
              level={level + 1}
              onSelect={onSelect}
              onDisassemble={onDisassemble}
              onAssemble={onAssemble}
              selectedPartId={selectedPartId}
            />
          ))}
        </div>
      )}
    </div>
  );
};
