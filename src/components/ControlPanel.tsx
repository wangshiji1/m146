import React, { useRef } from 'react';
import {
  Upload,
  Package,
  Wrench,
  RotateCcw,
  Zap,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  Maximize,
  ZoomIn,
  ZoomOut,
  Move,
  Crosshair,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Target,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ToolButton } from './ToolButton';
import { WorkflowManager } from './WorkflowManager';
import { useSimulationStore } from '@/store/useSimulationStore';
import { useModelLoader } from '@/hooks/useModelLoader';
import { useConstraint } from '@/hooks/useConstraint';
import { useViewController } from '@/hooks/useViewController';
import type { CameraMode, AssemblyMode } from '@/types/simulation';

interface ControlPanelProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  isCollapsed,
  onToggleCollapse,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const {
    assemblyMode,
    setAssemblyMode,
    modelLoaded,
    showCollision,
    setShowCollision,
    showConstraints,
    setShowConstraints,
    explodedView,
    setExplodedView,
    viewState,
  } = useSimulationStore();

  const { loadSampleModel, loadGLTFModelFromFile, unloadModel } = useModelLoader();
  const { toggleExplodedView } = useConstraint();
  const {
    setCameraMode,
    lockView,
    resetView,
    zoomIn,
    zoomOut,
    setFieldOfView,
    togglePointerLock,
  } = useViewController();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await loadGLTFModelFromFile(file);
    }
  };

  const handleExplodedView = () => {
    const newState = !explodedView;
    setExplodedView(newState);
    toggleExplodedView(newState);
  };

  const cameraModes: { mode: CameraMode; label: string; icon: typeof Crosshair }[] = [
    { mode: 'orbit', label: '轨道', icon: Maximize },
    { mode: 'firstPerson', label: '第一人称', icon: Eye },
    { mode: 'follow', label: '跟随', icon: Target },
  ];

  const assemblyModes: { mode: AssemblyMode; label: string; icon: typeof Package }[] = [
    { mode: 'disassemble', label: '拆解模式', icon: Package },
    { mode: 'assemble', label: '组装模式', icon: Wrench },
  ];

  return (
    <div
      className={cn(
        'h-full bg-slate-900/90 backdrop-blur-md border-r border-slate-700/50 flex flex-col transition-all duration-300',
        isCollapsed ? 'w-16' : 'w-72'
      )}
    >
      <div className="flex items-center justify-between p-4 border-b border-slate-700/50">
        {!isCollapsed && (
          <h2 className="text-lg font-bold text-cyan-400 tracking-wide">控制面板</h2>
        )}
        <button
          onClick={onToggleCollapse}
          className="p-2 hover:bg-slate-700/50 rounded-lg transition-colors"
        >
          {isCollapsed ? (
            <ChevronRight size={20} className="text-slate-400" />
          ) : (
            <ChevronLeft size={20} className="text-slate-400" />
          )}
        </button>
      </div>

      {!isCollapsed && (
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          <section>
            <h3 className="text-sm font-semibold text-slate-400 mb-3 uppercase tracking-wider">
              模型加载
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <ToolButton
                icon={Upload}
                label="导入模型"
                onClick={() => fileInputRef.current?.click()}
                size="sm"
              />
              <ToolButton
                icon={Package}
                label="示例电机"
                onClick={() => loadSampleModel('motor')}
                size="sm"
                variant="primary"
              />
              <ToolButton
                icon={RotateCcw}
                label="重置模型"
                onClick={() => unloadModel()}
                disabled={!modelLoaded}
                size="sm"
                variant="danger"
              />
              <ToolButton
                icon={Maximize}
                label="爆炸视图"
                onClick={handleExplodedView}
                active={explodedView}
                disabled={!modelLoaded}
                size="sm"
              />
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".gltf,.glb"
              onChange={handleFileChange}
              className="hidden"
            />
          </section>

          <section>
            <h3 className="text-sm font-semibold text-slate-400 mb-3 uppercase tracking-wider">
              拆装模式
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {assemblyModes.map(({ mode, label, icon }) => (
                <ToolButton
                  key={mode}
                  icon={icon}
                  label={label}
                  onClick={() => setAssemblyMode(mode)}
                  active={assemblyMode === mode}
                  disabled={!modelLoaded}
                  size="sm"
                  variant={assemblyMode === mode ? 'primary' : 'secondary'}
                />
              ))}
            </div>
          </section>

          <section>
            <h3 className="text-sm font-semibold text-slate-400 mb-3 uppercase tracking-wider">
              显示选项
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <ToolButton
                icon={showCollision ? Eye : EyeOff}
                label="碰撞检测"
                onClick={() => setShowCollision(!showCollision)}
                active={showCollision}
                disabled={!modelLoaded}
                size="sm"
              />
              <ToolButton
                icon={AlertTriangle}
                label="约束显示"
                onClick={() => setShowConstraints(!showConstraints)}
                active={showConstraints}
                disabled={!modelLoaded}
                size="sm"
              />
            </div>
          </section>

          <section>
            <h3 className="text-sm font-semibold text-slate-400 mb-3 uppercase tracking-wider">
              自定义流程
            </h3>
            <WorkflowManager />
          </section>

          <section>
            <h3 className="text-sm font-semibold text-slate-400 mb-3 uppercase tracking-wider">
              视角控制
            </h3>
            <div className="grid grid-cols-3 gap-2 mb-3">
              {cameraModes.map(({ mode, label, icon }) => (
                <ToolButton
                  key={mode}
                  icon={icon}
                  label={label}
                  onClick={() => {
                    setCameraMode(mode);
                    if (mode === 'firstPerson') {
                      togglePointerLock();
                    }
                  }}
                  active={viewState.cameraMode === mode}
                  disabled={!modelLoaded}
                  size="sm"
                  variant={viewState.cameraMode === mode ? 'primary' : 'secondary'}
                />
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <ToolButton
                icon={ZoomIn}
                label="放大"
                onClick={zoomIn}
                disabled={!modelLoaded || viewState.cameraMode !== 'orbit'}
                size="sm"
              />
              <ToolButton
                icon={ZoomOut}
                label="缩小"
                onClick={zoomOut}
                disabled={!modelLoaded || viewState.cameraMode !== 'orbit'}
                size="sm"
              />
              <ToolButton
                icon={viewState.isLocked ? Lock : Unlock}
                label={viewState.isLocked ? '解锁' : '锁定'}
                onClick={() => lockView(!viewState.isLocked)}
                disabled={!modelLoaded}
                size="sm"
                variant={viewState.isLocked ? 'warning' : 'secondary'}
              />
            </div>
            <div className="mt-3">
              <label className="text-xs text-slate-400 mb-1 block">
                视野: {viewState.fieldOfView}°
              </label>
              <input
                type="range"
                min="20"
                max="100"
                value={viewState.fieldOfView}
                onChange={(e) => setFieldOfView(Number(e.target.value))}
                className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-500"
              />
            </div>
            <div className="mt-3">
              <ToolButton
                icon={RotateCcw}
                label="重置视角"
                onClick={resetView}
                size="sm"
                className="w-full"
              />
            </div>
          </section>

          {viewState.cameraMode === 'firstPerson' && (
            <section className="p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-lg">
              <h4 className="text-xs font-semibold text-cyan-400 mb-2">操作说明</h4>
              <ul className="text-xs text-slate-300 space-y-1">
                <li>• W/S - 前进/后退</li>
                <li>• A/D - 左移/右移</li>
                <li>• Q/E - 下降/上升</li>
                <li>• 鼠标 - 视角转向</li>
                <li>• ESC - 退出鼠标锁定</li>
              </ul>
            </section>
          )}
        </div>
      )}

      {isCollapsed && modelLoaded && (
        <div className="flex-1 flex flex-col items-center gap-2 p-2">
          <button
            onClick={() => loadSampleModel('motor')}
            className="p-3 hover:bg-slate-700/50 rounded-lg transition-colors"
            title="加载示例模型"
          >
            <Package size={20} className="text-cyan-400" />
          </button>
          <button
            onClick={resetView}
            className="p-3 hover:bg-slate-700/50 rounded-lg transition-colors"
            title="重置视角"
          >
            <RotateCcw size={20} className="text-slate-400" />
          </button>
          <button
            onClick={() => lockView(!viewState.isLocked)}
            className="p-3 hover:bg-slate-700/50 rounded-lg transition-colors"
            title={viewState.isLocked ? '解锁视角' : '锁定视角'}
          >
            {viewState.isLocked ? (
              <Lock size={20} className="text-orange-400" />
            ) : (
              <Unlock size={20} className="text-slate-400" />
            )}
          </button>
        </div>
      )}
    </div>
  );
};
