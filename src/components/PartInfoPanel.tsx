import React from 'react';
import { X, Info, Tag, Weight, Ruler, Factory, FileText, Wrench, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSimulationStore } from '@/store/useSimulationStore';
import { getPartInfo } from '@/utils/partInfoUtils';

export const PartInfoPanel: React.FC = () => {
  const selectedPartId = useSimulationStore((state) => state.selectedPartId);
  const parts = useSimulationStore((state) => state.parts);
  const setSelectedPartId = useSimulationStore((state) => state.setSelectedPartId);

  const selectedPart = parts.find((p) => p.id === selectedPartId);

  if (!selectedPart) return null;

  const info = getPartInfo(selectedPart.id, selectedPart.name);

  const statusLabels: Record<string, { label: string; color: string }> = {
    assembled: { label: '已组装', color: 'text-emerald-400 bg-emerald-500/10' },
    disassembling: { label: '拆解中', color: 'text-orange-400 bg-orange-500/10' },
    disassembled: { label: '已拆解', color: 'text-slate-400 bg-slate-500/10' },
    assembling: { label: '组装中', color: 'text-cyan-400 bg-cyan-500/10' },
  };
  const statusInfo = statusLabels[selectedPart.status] || statusLabels.assembled;

  return (
    <div
      className={cn(
        'absolute top-4 left-4 z-20 w-80',
        'bg-slate-900/95 backdrop-blur-md border border-slate-700/50 rounded-xl shadow-2xl',
        'animate-in slide-in-from-left duration-300'
      )}
      style={{ animation: 'slideInLeft 0.3s ease-out' }}
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700/50">
        <div className="flex items-center gap-2">
          <Info size={16} className="text-cyan-400" />
          <h3 className="text-sm font-bold text-cyan-400">零件信息</h3>
        </div>
        <button
          onClick={() => setSelectedPartId(null)}
          className="p-1 hover:bg-slate-700/50 rounded-lg transition-colors"
        >
          <X size={16} className="text-slate-400" />
        </button>
      </div>

      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-lg font-bold text-white">{selectedPart.name}</h4>
          <span className={cn('px-2 py-0.5 rounded text-xs font-medium', statusInfo.color)}>
            {statusInfo.label}
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Tag size={12} />
          <span>{info.category}</span>
          <span className="text-slate-600">|</span>
          <Factory size={12} />
          <span>{info.manufacturer}</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="p-2 bg-slate-800/60 rounded-lg">
            <div className="flex items-center gap-1 text-xs text-slate-400 mb-1">
              <FileText size={10} />
              <span>型号</span>
            </div>
            <div className="text-sm font-medium text-slate-200">{info.modelNumber}</div>
          </div>
          <div className="p-2 bg-slate-800/60 rounded-lg">
            <div className="flex items-center gap-1 text-xs text-slate-400 mb-1">
              <Weight size={10} />
              <span>重量</span>
            </div>
            <div className="text-sm font-medium text-slate-200">{info.weight}</div>
          </div>
          <div className="p-2 bg-slate-800/60 rounded-lg">
            <div className="flex items-center gap-1 text-xs text-slate-400 mb-1">
              <Ruler size={10} />
              <span>尺寸</span>
            </div>
            <div className="text-sm font-medium text-slate-200">{info.dimensions}</div>
          </div>
          <div className="p-2 bg-slate-800/60 rounded-lg">
            <div className="flex items-center gap-1 text-xs text-slate-400 mb-1">
              <Wrench size={10} />
              <span>材料</span>
            </div>
            <div className="text-sm font-medium text-slate-200">{info.material}</div>
          </div>
        </div>

        <div className="p-3 bg-cyan-500/5 border border-cyan-500/20 rounded-lg">
          <div className="flex items-center gap-1 text-xs font-semibold text-cyan-400 mb-1">
            <Info size={10} />
            <span>用途</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">{info.usage}</p>
        </div>

        {Object.keys(info.specifications).length > 0 && (
          <div className="p-3 bg-slate-800/40 rounded-lg">
            <div className="text-xs font-semibold text-slate-400 mb-2">技术参数</div>
            <div className="space-y-1">
              {Object.entries(info.specifications).map(([key, value]) => (
                <div key={key} className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">{key}</span>
                  <span className="text-slate-200 font-medium">{value}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {info.notes && info.notes !== '暂无备注信息' && (
          <div className="p-3 bg-amber-500/5 border border-amber-500/20 rounded-lg">
            <div className="flex items-center gap-1 text-xs font-semibold text-amber-400 mb-1">
              <AlertCircle size={10} />
              <span>注意事项</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{info.notes}</p>
          </div>
        )}

        <div className="pt-2 border-t border-slate-700/50">
          <div className="text-xs text-slate-500">
            ID: {selectedPart.id.slice(0, 12)}...
          </div>
        </div>
      </div>

      <style>{`
        @keyframes slideInLeft {
          from {
            opacity: 0;
            transform: translateX(-20px);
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
