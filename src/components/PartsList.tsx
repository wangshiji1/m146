import React, { useState } from 'react';
import { Search, ChevronLeft, ChevronRight, Layers, Box } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PartTreeNode } from './PartTreeNode';
import { useSimulationStore } from '@/store/useSimulationStore';
import { usePartPicker } from '@/hooks/usePartPicker';
import { useConstraint } from '@/hooks/useConstraint';
import { useViewController } from '@/hooks/useViewController';

interface PartsListProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

export const PartsList: React.FC<PartsListProps> = ({
  isCollapsed,
  onToggleCollapse,
}) => {
  const { parts, selectedPartId, modelLoaded, assemblyMode } =
    useSimulationStore();
  const { focusOnPart, setSelectedPartId } = usePartPicker();
  const { disassemblePart, assemblePart } = useConstraint();
  const { setFollowTarget, viewState } = useViewController();

  const [searchQuery, setSearchQuery] = useState('');

  const rootParts = parts.filter((p) => p.parentId === null);

  const filteredParts = searchQuery
    ? parts.filter((p) =>
        p.name.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : parts;

  const stats = {
    total: parts.length,
    assembled: parts.filter((p) => p.status === 'assembled').length,
    disassembled: parts.filter((p) => p.status === 'disassembled').length,
    inProgress: parts.filter(
      (p) => p.status === 'disassembling' || p.status === 'assembling'
    ).length,
  };

  const handleSelectPart = (partId: string) => {
    focusOnPart(partId);
    if (viewState.cameraMode === 'follow') {
      setFollowTarget(partId);
    }
  };

  const handleDisassemble = async (partId: string) => {
    await disassemblePart(partId);
  };

  const handleAssemble = async (partId: string) => {
    await assemblePart(partId);
  };

  return (
    <div
      className={cn(
        'h-full bg-slate-900/90 backdrop-blur-md border-l border-slate-700/50 flex flex-col transition-all duration-300',
        isCollapsed ? 'w-16' : 'w-80'
      )}
    >
      <div className="flex items-center justify-between p-4 border-b border-slate-700/50">
        {!isCollapsed && (
          <div className="flex items-center gap-2">
            <Layers size={20} className="text-cyan-400" />
            <h2 className="text-lg font-bold text-cyan-400 tracking-wide">零件列表</h2>
          </div>
        )}
        <button
          onClick={onToggleCollapse}
          className="p-2 hover:bg-slate-700/50 rounded-lg transition-colors"
        >
          {isCollapsed ? (
            <ChevronLeft size={20} className="text-slate-400" />
          ) : (
            <ChevronRight size={20} className="text-slate-400" />
          )}
        </button>
      </div>

      {!isCollapsed && modelLoaded && (
        <>
          <div className="p-4 border-b border-slate-700/50">
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="p-2 bg-slate-800/50 rounded-lg">
                <div className="text-xl font-bold text-slate-200">{stats.total}</div>
                <div className="text-xs text-slate-400">总计</div>
              </div>
              <div className="p-2 bg-emerald-500/10 rounded-lg">
                <div className="text-xl font-bold text-emerald-400">{stats.assembled}</div>
                <div className="text-xs text-slate-400">已装</div>
              </div>
              <div className="p-2 bg-slate-500/10 rounded-lg">
                <div className="text-xl font-bold text-slate-400">{stats.disassembled}</div>
                <div className="text-xs text-slate-400">已拆</div>
              </div>
              <div className="p-2 bg-orange-500/10 rounded-lg">
                <div className="text-xl font-bold text-orange-400">{stats.inProgress}</div>
                <div className="text-xs text-slate-400">进行</div>
              </div>
            </div>
          </div>

          <div className="p-4">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="搜索零件..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-800/50 border border-slate-700 rounded-lg text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 pb-4">
            {searchQuery ? (
              <div className="space-y-1">
                {filteredParts.map((part) => (
                  <div
                    key={part.id}
                    onClick={() => handleSelectPart(part.id)}
                    className={cn(
                      'flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer transition-all',
                      'hover:bg-slate-700/50 border border-transparent',
                      selectedPartId === part.id && 'bg-cyan-500/20 border-cyan-500/50'
                    )}
                  >
                    <Box size={14} className="text-slate-400" />
                    <span className="flex-1 text-sm text-slate-200 truncate">
                      {part.name}
                    </span>
                    {part.status === 'assembled' && assemblyMode === 'disassemble' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDisassemble(part.id);
                        }}
                        className="px-2 py-0.5 text-xs bg-orange-600 hover:bg-orange-500 text-white rounded"
                      >
                        拆
                      </button>
                    )}
                    {part.status === 'disassembled' && assemblyMode === 'assemble' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAssemble(part.id);
                        }}
                        className="px-2 py-0.5 text-xs bg-emerald-600 hover:bg-emerald-500 text-white rounded"
                      >
                        装
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-1">
                {rootParts.map((rootPart) => (
                  <PartTreeNode
                    key={rootPart.id}
                    part={rootPart}
                    parts={parts}
                    onSelect={handleSelectPart}
                    onDisassemble={assemblyMode === 'disassemble' ? handleDisassemble : undefined}
                    onAssemble={assemblyMode === 'assemble' ? handleAssemble : undefined}
                    selectedPartId={selectedPartId}
                  />
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {!isCollapsed && !modelLoaded && (
        <div className="flex-1 flex items-center justify-center text-slate-500">
          <div className="text-center">
            <Box size={48} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm">请先加载模型</p>
          </div>
        </div>
      )}

      {isCollapsed && modelLoaded && (
        <div className="flex-1 flex flex-col items-center gap-2 p-2">
          <div className="text-xs text-cyan-400 font-bold">{stats.total}</div>
          <div className="text-xs text-emerald-400">{stats.assembled}</div>
          <div className="text-xs text-slate-400">{stats.disassembled}</div>
        </div>
      )}
    </div>
  );
};
