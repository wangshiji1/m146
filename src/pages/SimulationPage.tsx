import React, { useState, useEffect } from 'react';
import { SceneViewer } from '@/components/SceneViewer';
import { ControlPanel } from '@/components/ControlPanel';
import { PartsList } from '@/components/PartsList';
import { AnimationBar } from '@/components/AnimationBar';
import { ToastContainer } from '@/components/InfoToast';
import { PartInfoPanel } from '@/components/PartInfoPanel';
import { useSimulationStore } from '@/store/useSimulationStore';
import { useModelLoader } from '@/hooks/useModelLoader';

export const SimulationPage: React.FC = () => {
  const [leftPanelCollapsed, setLeftPanelCollapsed] = useState(false);
  const [rightPanelCollapsed, setRightPanelCollapsed] = useState(false);
  const { toasts, removeToast, modelLoaded } = useSimulationStore();
  const { loadSampleModel } = useModelLoader();

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!modelLoaded) {
        loadSampleModel('motor');
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [loadSampleModel, modelLoaded]);

  return (
    <div className="w-screen h-screen flex flex-col bg-slate-900 overflow-hidden">
      <header className="h-14 bg-slate-900/90 backdrop-blur-md border-b border-slate-700/50 flex items-center justify-between px-6 shrink-0">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-xl flex items-center justify-center shadow-lg shadow-cyan-500/30">
              <svg
                className="w-6 h-6 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-bold text-white tracking-wide">
                工业设备拆装仿真系统
              </h1>
              <p className="text-xs text-slate-400">
                Industrial Equipment Disassembly Simulation
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="hidden md:flex items-center gap-4 text-xs text-slate-400">
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 bg-cyan-500 rounded-full" />
              <span>Three.js 渲染</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
              <span>实时物理</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 bg-orange-500 rounded-full" />
              <span>动画编排</span>
            </div>
          </div>

          <div className="h-8 w-px bg-slate-700" />

          <div className="text-right">
            <div className="text-xs text-slate-500">模块状态</div>
            <div className="flex items-center gap-1 mt-0.5">
              <span
                className={`text-xs font-medium ${
                  modelLoaded ? 'text-emerald-400' : 'text-slate-500'
                }`}
              >
                模型加载
              </span>
              <span
                className={`w-2 h-2 rounded-full ${
                  modelLoaded ? 'bg-emerald-500' : 'bg-slate-600'
                }`}
              />
            </div>
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <ControlPanel
          isCollapsed={leftPanelCollapsed}
          onToggleCollapse={() => setLeftPanelCollapsed(!leftPanelCollapsed)}
        />

        <main className="flex-1 relative">
          <SceneViewer />
          <PartInfoPanel />
        </main>

        <PartsList
          isCollapsed={rightPanelCollapsed}
          onToggleCollapse={() => setRightPanelCollapsed(!rightPanelCollapsed)}
        />
      </div>

      <AnimationBar />

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  );
};
