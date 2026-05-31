import React, { useState } from 'react';
import {
  Play,
  Pause,
  Square,
  SkipBack,
  SkipForward,
  FastForward,
  Rewind,
  List,
  Zap,
  Wrench,
  ChevronUp,
  ChevronDown,
  CheckCircle2,
  Circle,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSimulationStore } from '@/store/useSimulationStore';
import { useAnimation } from '@/hooks/useAnimation';

export const AnimationBar: React.FC = () => {
  const modelLoaded = useSimulationStore((state) => state.modelLoaded);
  const animationSequence = useSimulationStore((state) => state.animationSequence);

  const {
    createDisassemblySequence,
    createAssemblySequence,
    playSequence,
    pauseSequence,
    stopSequence,
    seekTo,
    setSpeed,
    stepForward,
    stepBackward,
    jumpToStep,
    getCurrentStep,
    getProgress,
    getStepsList,
    formatTime,
  } = useAnimation();

  const currentStep = getCurrentStep();
  const progress = getProgress();
  const stepsList = getStepsList();
  const [showStepList, setShowStepList] = useState(false);

  const speedOptions = [0.25, 0.5, 1, 1.5, 2, 3];

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!animationSequence) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(1, x / rect.width));
    seekTo(percentage * animationSequence.totalDuration);
  };

  return (
    <div
      className={cn(
        'bg-slate-900/90 backdrop-blur-md border-t border-slate-700/50',
        'flex flex-col transition-all duration-300'
      )}
    >
      {showStepList && animationSequence && (
        <div className="border-b border-slate-700/50 max-h-48 overflow-y-auto">
          <div className="px-4 py-2">
            <div className="grid grid-cols-1 gap-0.5">
              {stepsList.map(({ step, index, isCompleted, isCurrent }) => (
                <button
                  key={step.id}
                  onClick={() => jumpToStep(index)}
                  className={cn(
                    'flex items-center gap-3 px-3 py-1.5 rounded-lg text-left transition-all',
                    'hover:bg-slate-700/50',
                    isCurrent && 'bg-cyan-500/15 border border-cyan-500/30',
                    isCompleted && !isCurrent && 'opacity-70',
                    !isCompleted && !isCurrent && 'opacity-50'
                  )}
                >
                  <div className="flex items-center justify-center w-5 h-5 shrink-0">
                    {isCompleted ? (
                      <CheckCircle2 size={14} className="text-emerald-400" />
                    ) : isCurrent ? (
                      <ArrowRight size={14} className="text-cyan-400" />
                    ) : (
                      <Circle size={14} className="text-slate-600" />
                    )}
                  </div>
                  <span className="text-xs text-slate-500 shrink-0">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span
                    className={cn(
                      'text-xs flex-1 truncate',
                      isCurrent ? 'text-cyan-300 font-medium' : 'text-slate-300'
                    )}
                  >
                    {step.description}
                  </span>
                  <span
                    className={cn(
                      'text-[10px] px-1.5 py-0.5 rounded shrink-0',
                      step.action === 'disassemble'
                        ? 'bg-orange-500/10 text-orange-400'
                        : 'bg-emerald-500/10 text-emerald-400'
                    )}
                  >
                    {step.action === 'disassemble' ? '拆解' : '组装'}
                  </span>
                  <span className="text-[10px] text-slate-500 shrink-0">
                    {(step.duration / 1000).toFixed(1)}s
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="h-16 flex items-center px-4 gap-4">
        <div className="flex items-center gap-2">
          <button
            onClick={createDisassemblySequence}
            disabled={!modelLoaded}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium text-xs transition-all',
              'bg-orange-600 hover:bg-orange-500 text-white',
              'disabled:opacity-50 disabled:cursor-not-allowed'
            )}
          >
            <Zap size={14} />
            拆解
          </button>
          <button
            onClick={createAssemblySequence}
            disabled={!modelLoaded}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium text-xs transition-all',
              'bg-emerald-600 hover:bg-emerald-500 text-white',
              'disabled:opacity-50 disabled:cursor-not-allowed'
            )}
          >
            <Wrench size={14} />
            组装
          </button>
        </div>

        <div className="w-px h-8 bg-slate-700" />

        <div className="flex items-center gap-0.5">
          <button
            onClick={stepBackward}
            disabled={!animationSequence || animationSequence.currentStepIndex === 0}
            className="p-1.5 hover:bg-slate-700/50 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            title="回退一步"
          >
            <RotateCcw size={16} className="text-slate-300" />
          </button>
          <button
            onClick={() => (animationSequence?.isPlaying ? pauseSequence() : playSequence())}
            disabled={!animationSequence}
            className={cn(
              'p-2.5 rounded-lg transition-all',
              animationSequence?.isPlaying
                ? 'bg-amber-500 hover:bg-amber-400'
                : 'bg-cyan-500 hover:bg-cyan-400',
              'disabled:opacity-30 disabled:cursor-not-allowed'
            )}
            title={animationSequence?.isPlaying ? '暂停' : '播放'}
          >
            {animationSequence?.isPlaying ? (
              <Pause size={18} className="text-white" />
            ) : (
              <Play size={18} className="text-white" />
            )}
          </button>
          <button
            onClick={stopSequence}
            disabled={!animationSequence}
            className="p-1.5 hover:bg-slate-700/50 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            title="停止并重置"
          >
            <Square size={16} className="text-slate-300" />
          </button>
          <button
            onClick={stepForward}
            disabled={!animationSequence || animationSequence.currentStepIndex >= (animationSequence?.steps.length ?? 0) - 1}
            className="p-1.5 hover:bg-slate-700/50 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            title="前进一步"
          >
            <ArrowRight size={16} className="text-slate-300" />
          </button>
        </div>

        <div className="w-px h-8 bg-slate-700" />

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setSpeed((animationSequence?.speed || 1) * 0.75)}
            disabled={!animationSequence}
            className="p-1.5 hover:bg-slate-700/50 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            title="减速"
          >
            <Rewind size={14} className="text-slate-300" />
          </button>
          <select
            value={animationSequence?.speed || 1}
            onChange={(e) => setSpeed(Number(e.target.value))}
            disabled={!animationSequence}
            className="px-1.5 py-0.5 bg-slate-800 border border-slate-600 rounded text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            {speedOptions.map((speed) => (
              <option key={speed} value={speed}>
                {speed}x
              </option>
            ))}
          </select>
          <button
            onClick={() => setSpeed((animationSequence?.speed || 1) * 1.5)}
            disabled={!animationSequence}
            className="p-1.5 hover:bg-slate-700/50 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            title="加速"
          >
            <FastForward size={14} className="text-slate-300" />
          </button>
        </div>

        <div className="flex-1 flex flex-col gap-1.5">
          <div
            className="h-1.5 bg-slate-700 rounded-full cursor-pointer group"
            onClick={handleSeek}
          >
            <div
              className="h-full bg-gradient-to-r from-cyan-500 to-cyan-400 rounded-full transition-all relative"
              style={{ width: `${progress * 100}%` }}
            >
              <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2.5 h-2.5 bg-white rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </div>

          <div className="flex items-center justify-between text-[10px]">
            <span className="text-slate-400 font-mono">
              {animationSequence ? formatTime(animationSequence.currentTime) : '00:00'}
            </span>
            {currentStep && (
              <div className="flex items-center gap-1.5 text-cyan-400">
                <List size={10} />
                <span>
                  {animationSequence!.currentStepIndex + 1}/{animationSequence!.steps.length}:{' '}
                  {currentStep.description}
                </span>
              </div>
            )}
            <span className="text-slate-400 font-mono">
              {animationSequence ? formatTime(animationSequence.totalDuration) : '00:00'}
            </span>
          </div>
        </div>

        <div className="w-px h-8 bg-slate-700" />

        <button
          onClick={() => setShowStepList(!showStepList)}
          disabled={!animationSequence}
          className={cn(
            'flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs transition-all',
            showStepList ? 'bg-cyan-500/20 text-cyan-400' : 'hover:bg-slate-700/50 text-slate-300',
            'disabled:opacity-30 disabled:cursor-not-allowed'
          )}
          title="步骤列表"
        >
          <List size={14} />
          <span className="hidden lg:inline">步骤</span>
          {showStepList ? <ChevronDown size={12} /> : <ChevronUp size={12} />}
        </button>

        <div className="text-right">
          <div className="text-[10px] text-slate-500">步骤</div>
          <div className="text-sm font-bold text-cyan-400">
            {animationSequence ? `${animationSequence.currentStepIndex + 1}/${animationSequence.steps.length}` : '0'}
          </div>
        </div>
      </div>
    </div>
  );
};
