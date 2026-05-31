import React, { useState, useEffect } from 'react';
import {
  Circle,
  Square,
  Save,
  FolderOpen,
  Trash2,
  Play,
  X,
  ChevronDown,
  ChevronUp,
  Clock,
  Package,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSimulationStore } from '@/store/useSimulationStore';
import { useConstraint } from '@/hooks/useConstraint';
import { useModelLoader } from '@/hooks/useModelLoader';
import {
  loadWorkflows,
  saveWorkflow,
  deleteWorkflow,
} from '@/utils/workflowUtils';
import type { CustomWorkflow } from '@/types/simulation';

export const WorkflowManager: React.FC = () => {
  const isRecording = useSimulationStore((state) => state.isRecording);
  const recordedSteps = useSimulationStore((state) => state.recordedSteps);
  const setIsRecording = useSimulationStore((state) => state.setIsRecording);
  const clearRecordedSteps = useSimulationStore((state) => state.clearRecordedSteps);
  const addCustomWorkflow = useSimulationStore((state) => state.addCustomWorkflow);
  const removeCustomWorkflow = useSimulationStore((state) => state.removeCustomWorkflow);
  const customWorkflows = useSimulationStore((state) => state.customWorkflows);
  const setCustomWorkflows = useSimulationStore((state) => state.setCustomWorkflows);
  const addToast = useSimulationStore((state) => state.addToast);
  const modelLoaded = useSimulationStore((state) => state.modelLoaded);
  const parts = useSimulationStore((state) => state.parts);
  const { disassemblePart, assemblePart } = useConstraint();
  const { loadSampleModel } = useModelLoader();

  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [workflowName, setWorkflowName] = useState('');
  const [showWorkflowList, setShowWorkflowList] = useState(false);
  const [playingWorkflowId, setPlayingWorkflowId] = useState<string | null>(null);
  const [playingStepIndex, setPlayingStepIndex] = useState(-1);

  useEffect(() => {
    const stored = loadWorkflows();
    if (stored.length > 0) {
      setCustomWorkflows(stored);
    }
  }, [setCustomWorkflows]);

  const handleStartRecording = () => {
    clearRecordedSteps();
    setIsRecording(true);
    addToast({ type: 'info', message: '开始录制拆装操作，每个拆/装动作将被记录', duration: 3000 });
  };

  const handleStopRecording = () => {
    setIsRecording(false);
    if (recordedSteps.length > 0) {
      setShowSaveDialog(true);
      setWorkflowName(`自定义流程 ${new Date().toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`);
    } else {
      addToast({ type: 'warning', message: '未记录到任何操作步骤', duration: 2000 });
    }
  };

  const handleSaveWorkflow = () => {
    if (!workflowName.trim()) {
      addToast({ type: 'warning', message: '请输入流程名称', duration: 2000 });
      return;
    }
    const workflow = saveWorkflow(workflowName, 'motor', recordedSteps);
    addCustomWorkflow(workflow);
    setShowSaveDialog(false);
    clearRecordedSteps();
    addToast({ type: 'success', message: `流程「${workflowName}」已保存，共 ${workflow.steps.length} 步`, duration: 3000 });
  };

  const handleDeleteWorkflow = (id: string) => {
    deleteWorkflow(id);
    removeCustomWorkflow(id);
    addToast({ type: 'info', message: '流程已删除', duration: 2000 });
  };

  const handlePlayWorkflow = async (workflow: CustomWorkflow) => {
    if (playingWorkflowId) {
      addToast({ type: 'warning', message: '正在播放其他流程，请等待完成', duration: 2000 });
      return;
    }

    if (!modelLoaded) {
      await loadSampleModel('motor');
    }

    setPlayingWorkflowId(workflow.id);
    setPlayingStepIndex(0);
    addToast({ type: 'info', message: `开始复现流程「${workflow.name}」`, duration: 2000 });

    for (let i = 0; i < workflow.steps.length; i++) {
      const step = workflow.steps[i];
      setPlayingStepIndex(i);

      const currentParts = useSimulationStore.getState().parts;
      const part = currentParts.find((p) => p.name === step.partName);

      if (!part) {
        addToast({ type: 'warning', message: `未找到零件: ${step.partName}，跳过`, duration: 1500 });
        continue;
      }

      if (step.action === 'disassemble' && part.status === 'assembled') {
        await disassemblePart(part.id);
      } else if (step.action === 'assemble' && part.status === 'disassembled') {
        await assemblePart(part.id);
      }

      await new Promise((resolve) => setTimeout(resolve, 500));
    }

    setPlayingWorkflowId(null);
    setPlayingStepIndex(-1);
    addToast({ type: 'success', message: `流程「${workflow.name}」复现完成`, duration: 3000 });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <button
          onClick={isRecording ? handleStopRecording : handleStartRecording}
          disabled={!modelLoaded}
          className={cn(
            'flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all',
            isRecording
              ? 'bg-red-600 hover:bg-red-500 text-white animate-pulse'
              : 'bg-slate-700/80 hover:bg-slate-600/80 text-slate-200',
            'disabled:opacity-50 disabled:cursor-not-allowed'
          )}
        >
          {isRecording ? (
            <>
              <Square size={14} />
              停止录制
            </>
          ) : (
            <>
              <Circle size={14} />
              录制操作
            </>
          )}
        </button>
        <button
          onClick={() => setShowWorkflowList(!showWorkflowList)}
          className={cn(
            'flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all',
            'bg-slate-700/80 hover:bg-slate-600/80 text-slate-200',
            customWorkflows.length > 0 && 'bg-cyan-600/30 border border-cyan-500/50'
          )}
        >
          <FolderOpen size={14} />
          已保存流程
          {customWorkflows.length > 0 && (
            <span className="px-1.5 py-0.5 bg-cyan-500 text-white text-xs rounded-full">
              {customWorkflows.length}
            </span>
          )}
        </button>
      </div>

      {isRecording && recordedSteps.length > 0 && (
        <div className="p-2 bg-red-500/10 border border-red-500/30 rounded-lg">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-semibold text-red-400">录制中</span>
            <span className="text-xs text-slate-400">{recordedSteps.length} 步</span>
          </div>
          <div className="max-h-20 overflow-y-auto space-y-0.5">
            {recordedSteps.map((step, i) => (
              <div key={i} className="flex items-center gap-2 text-xs">
                <span className={cn(
                  'w-1.5 h-1.5 rounded-full',
                  step.action === 'disassemble' ? 'bg-orange-400' : 'bg-emerald-400'
                )} />
                <span className="text-slate-300 truncate">{step.partName}</span>
                <span className="text-slate-500">{step.action === 'disassemble' ? '拆解' : '组装'}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {showSaveDialog && (
        <div className="p-3 bg-slate-800/80 border border-slate-600 rounded-lg space-y-2">
          <div className="text-xs font-semibold text-slate-300">保存自定义流程</div>
          <input
            type="text"
            value={workflowName}
            onChange={(e) => setWorkflowName(e.target.value)}
            placeholder="输入流程名称..."
            className="w-full px-3 py-1.5 bg-slate-700/50 border border-slate-600 rounded text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            autoFocus
          />
          <div className="flex gap-2">
            <button
              onClick={handleSaveWorkflow}
              className="flex-1 flex items-center justify-center gap-1 px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded text-xs font-medium transition-colors"
            >
              <Save size={12} />
              保存
            </button>
            <button
              onClick={() => {
                setShowSaveDialog(false);
                clearRecordedSteps();
              }}
              className="flex-1 flex items-center justify-center gap-1 px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded text-xs font-medium transition-colors"
            >
              取消
            </button>
          </div>
        </div>
      )}

      {showWorkflowList && (
        <div className="p-2 bg-slate-800/60 border border-slate-600/50 rounded-lg space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-300">已保存的流程</span>
            <button
              onClick={() => setShowWorkflowList(false)}
              className="p-0.5 hover:bg-slate-700 rounded"
            >
              <ChevronUp size={14} className="text-slate-400" />
            </button>
          </div>

          {customWorkflows.length === 0 ? (
            <div className="text-xs text-slate-500 text-center py-3">
              暂无保存的流程，录制操作后可保存
            </div>
          ) : (
            <div className="max-h-48 overflow-y-auto space-y-1.5">
              {customWorkflows.map((workflow) => (
                <div
                  key={workflow.id}
                  className={cn(
                    'p-2 bg-slate-700/40 rounded-lg border',
                    playingWorkflowId === workflow.id
                      ? 'border-cyan-500/50 bg-cyan-500/5'
                      : 'border-transparent'
                  )}
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <Package size={12} className="text-cyan-400 shrink-0" />
                      <span className="text-xs font-medium text-slate-200 truncate">
                        {workflow.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => handlePlayWorkflow(workflow)}
                        disabled={!!playingWorkflowId}
                        className="p-1 hover:bg-cyan-500/20 rounded transition-colors disabled:opacity-30"
                        title="复现流程"
                      >
                        <Play size={12} className="text-cyan-400" />
                      </button>
                      <button
                        onClick={() => handleDeleteWorkflow(workflow.id)}
                        className="p-1 hover:bg-red-500/20 rounded transition-colors"
                        title="删除"
                      >
                        <Trash2 size={12} className="text-red-400" />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span>{workflow.steps.length} 步</span>
                    <span className="flex items-center gap-1">
                      <Clock size={10} />
                      {new Date(workflow.createdAt).toLocaleDateString('zh-CN')}
                    </span>
                  </div>

                  {playingWorkflowId === workflow.id && playingStepIndex >= 0 && (
                    <div className="mt-1.5">
                      <div className="h-1 bg-slate-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-cyan-500 transition-all duration-300"
                          style={{ width: `${((playingStepIndex + 1) / workflow.steps.length) * 100}%` }}
                        />
                      </div>
                      <div className="text-xs text-cyan-400 mt-0.5">
                        执行中: {playingStepIndex + 1}/{workflow.steps.length}
                      </div>
                    </div>
                  )}

                  <div className="mt-1 flex flex-wrap gap-1">
                    {workflow.steps.slice(0, 4).map((step, i) => (
                      <span
                        key={i}
                        className={cn(
                          'inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px]',
                          step.action === 'disassemble'
                            ? 'bg-orange-500/10 text-orange-400'
                            : 'bg-emerald-500/10 text-emerald-400'
                        )}
                      >
                        {step.partName}
                      </span>
                    ))}
                    {workflow.steps.length > 4 && (
                      <span className="px-1.5 py-0.5 text-[10px] text-slate-500">
                        +{workflow.steps.length - 4}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
