import { useCallback, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useSimulationStore } from '@/store/useSimulationStore';
import {
  generateFullDisassemblySequence,
  generateFullAssemblySequence,
  calculateStepProgress,
  getPartTransformAtTime,
  formatTime,
} from '@/utils/animationUtils';
import type { AnimationSequence, AnimationStep, CustomWorkflowStep } from '@/types/simulation';

export const useAnimation = () => {
  const setAnimationSequence = useSimulationStore((state) => state.setAnimationSequence);
  const updatePart = useSimulationStore((state) => state.updatePart);
  const addToast = useSimulationStore((state) => state.addToast);
  const isRecording = useSimulationStore((state) => state.isRecording);
  const addRecordedStep = useSimulationStore((state) => state.addRecordedStep);

  const animationFrameRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const partsRef = useRef(useSimulationStore.getState().parts);
  const animationSequenceRef = useRef<AnimationSequence | null>(null);

  useEffect(() => {
    partsRef.current = useSimulationStore.getState().parts;
    const unsub1 = useSimulationStore.subscribe((state) => {
      partsRef.current = state.parts;
    });
    const unsub2 = useSimulationStore.subscribe((state) => {
      animationSequenceRef.current = state.animationSequence;
    });
    return () => {
      unsub1();
      unsub2();
    };
  }, []);

  const getParts = useCallback(() => partsRef.current, []);
  const getSequence = useCallback(() => animationSequenceRef.current, []);

  const recordStep = useCallback(
    (partId: string, action: 'disassemble' | 'assemble') => {
      if (!isRecording) return;
      const parts = getParts();
      const part = parts.find((p) => p.id === partId);
      if (!part) return;
      const step: CustomWorkflowStep = {
        partId,
        partName: part.name,
        action,
        timestamp: Date.now(),
      };
      addRecordedStep(step);
    },
    [isRecording, addRecordedStep, getParts]
  );

  const createDisassemblySequence = useCallback(() => {
    const parts = getParts();
    const constraints = parts.flatMap((p) => p.constraints);
    const sequence = generateFullDisassemblySequence(parts, constraints);
    setAnimationSequence(sequence);
    addToast({
      type: 'info',
      message: `已创建拆解序列，共 ${sequence.steps.length} 个步骤`,
      duration: 2000,
    });
    return sequence;
  }, [setAnimationSequence, addToast, getParts]);

  const createAssemblySequence = useCallback(() => {
    const parts = getParts();
    const constraints = parts.flatMap((p) => p.constraints);
    const sequence = generateFullAssemblySequence(parts, constraints);
    setAnimationSequence(sequence);
    addToast({
      type: 'info',
      message: `已创建组装序列，共 ${sequence.steps.length} 个步骤`,
      duration: 2000,
    });
    return sequence;
  }, [setAnimationSequence, addToast, getParts]);

  const seekTo = useCallback(
    (time: number) => {
      const animationSequence = getSequence();
      if (!animationSequence) return;

      const parts = getParts();
      const clampedTime = Math.max(0, Math.min(animationSequence.totalDuration, time));
      const { stepIndex, stepProgress } = calculateStepProgress(animationSequence, clampedTime);
      const constraints = parts.flatMap((p) => p.constraints);

      for (let i = 0; i <= stepIndex; i++) {
        const step = animationSequence.steps[i];
        const part = parts.find((p) => p.id === step.partId);
        if (!part || !part.mesh) continue;

        let progress = 1;
        if (i === stepIndex) {
          progress = stepProgress;
        }

        const transform = getPartTransformAtTime(part, step.action, progress, constraints);
        part.mesh.position.copy(transform.position);
        part.mesh.rotation.copy(transform.rotation);

        updatePart(part.id, {
          currentPosition: transform.position,
          currentRotation: transform.rotation,
          status:
            progress === 1
              ? step.action === 'disassemble'
                ? 'disassembled'
                : 'assembled'
              : step.action === 'disassemble'
              ? 'disassembling'
              : 'assembling',
        });
      }

      for (let i = stepIndex + 1; i < animationSequence.steps.length; i++) {
        const step = animationSequence.steps[i];
        const part = parts.find((p) => p.id === step.partId);
        if (!part || !part.mesh) continue;

        const resetPos = step.action === 'disassemble' ? part.originalPosition : part.disassembledPosition;
        const resetRot = step.action === 'disassemble' ? part.originalRotation : new THREE.Euler();

        part.mesh.position.copy(resetPos);
        part.mesh.rotation.copy(resetRot);

        updatePart(part.id, {
          currentPosition: resetPos.clone(),
          currentRotation: resetRot.clone(),
          status: step.action === 'disassemble' ? 'assembled' : 'disassembled',
        });
      }

      setAnimationSequence({
        ...animationSequence,
        currentTime: clampedTime,
        currentStepIndex: stepIndex,
      });
    },
    [updatePart, setAnimationSequence, getParts, getSequence]
  );

  const playSequence = useCallback(() => {
    const animationSequence = getSequence();
    if (!animationSequence) return;
    setAnimationSequence({ ...animationSequence, isPlaying: true });
    lastTimeRef.current = performance.now();
  }, [setAnimationSequence, getSequence]);

  const pauseSequence = useCallback(() => {
    const animationSequence = getSequence();
    if (!animationSequence) return;
    setAnimationSequence({ ...animationSequence, isPlaying: false });
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
  }, [setAnimationSequence, getSequence]);

  const stopSequence = useCallback(() => {
    const animationSequence = getSequence();
    if (!animationSequence) return;
    setAnimationSequence({ ...animationSequence, isPlaying: false, currentTime: 0, currentStepIndex: 0 });
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
  }, [setAnimationSequence, getSequence]);

  const setSpeed = useCallback(
    (speed: number) => {
      const animationSequence = getSequence();
      if (!animationSequence) return;
      setAnimationSequence({ ...animationSequence, speed });
    },
    [setAnimationSequence, getSequence]
  );

  const nextStep = useCallback(() => {
    const animationSequence = getSequence();
    if (!animationSequence) return;
    const nextIndex = Math.min(animationSequence.currentStepIndex + 1, animationSequence.steps.length - 1);
    let targetTime = 0;
    for (let i = 0; i <= nextIndex; i++) {
      const step = animationSequence.steps[i];
      targetTime += step.delay + step.duration;
    }
    seekTo(targetTime);
  }, [seekTo, getSequence]);

  const prevStep = useCallback(() => {
    const animationSequence = getSequence();
    if (!animationSequence) return;
    const prevIndex = Math.max(animationSequence.currentStepIndex - 1, 0);
    let targetTime = 0;
    for (let i = 0; i < prevIndex; i++) {
      const step = animationSequence.steps[i];
      targetTime += step.delay + step.duration;
    }
    seekTo(targetTime);
  }, [seekTo, getSequence]);

  const stepForward = useCallback(() => {
    const animationSequence = getSequence();
    if (!animationSequence) return;

    const currentStep = animationSequence.steps[animationSequence.currentStepIndex];
    if (currentStep) {
      recordStep(currentStep.partId, currentStep.action);
    }

    const nextIndex = animationSequence.currentStepIndex + 1;
    if (nextIndex >= animationSequence.steps.length) {
      seekTo(animationSequence.totalDuration);
      setAnimationSequence({ ...animationSequence, isPlaying: false });
      addToast({ type: 'success', message: '所有步骤已完成', duration: 2000 });
      return;
    }

    let targetTime = 0;
    for (let i = 0; i <= nextIndex; i++) {
      targetTime += animationSequence.steps[i].delay + animationSequence.steps[i].duration;
    }
    seekTo(targetTime);
  }, [seekTo, setAnimationSequence, addToast, recordStep, getSequence]);

  const stepBackward = useCallback(() => {
    const animationSequence = getSequence();
    if (!animationSequence) return;

    const prevIndex = Math.max(animationSequence.currentStepIndex - 1, 0);
    let targetTime = 0;
    for (let i = 0; i < prevIndex; i++) {
      targetTime += animationSequence.steps[i].delay + animationSequence.steps[i].duration;
    }
    seekTo(targetTime);
  }, [seekTo, getSequence]);

  const jumpToStep = useCallback(
    (stepIndex: number) => {
      const animationSequence = getSequence();
      if (!animationSequence) return;
      const clampedIndex = Math.max(0, Math.min(stepIndex, animationSequence.steps.length - 1));
      let targetTime = 0;
      for (let i = 0; i < clampedIndex; i++) {
        targetTime += animationSequence.steps[i].delay + animationSequence.steps[i].duration;
      }
      seekTo(targetTime);
    },
    [seekTo, getSequence]
  );

  useEffect(() => {
    const animationSequence = useSimulationStore.getState().animationSequence;
    if (!animationSequence?.isPlaying) return;

    const animate = (currentTime: number) => {
      const seq = useSimulationStore.getState().animationSequence;
      if (!seq || !seq.isPlaying) return;

      const deltaTime = (currentTime - lastTimeRef.current) * seq.speed;
      lastTimeRef.current = currentTime;

      const newTime = Math.min(seq.currentTime + deltaTime, seq.totalDuration);

      if (newTime >= seq.totalDuration) {
        seekTo(seq.totalDuration);
        const currentSeq = useSimulationStore.getState().animationSequence;
        if (currentSeq) {
          setAnimationSequence({ ...currentSeq, isPlaying: false });
        }
        addToast({ type: 'success', message: '动画播放完成', duration: 2000 });
        return;
      }

      seekTo(newTime);
      animationFrameRef.current = requestAnimationFrame(animate);
    };

    lastTimeRef.current = performance.now();
    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [useSimulationStore.getState().animationSequence?.isPlaying, seekTo, setAnimationSequence, addToast]);

  const getCurrentStep = useCallback((): AnimationStep | null => {
    const animationSequence = getSequence();
    if (!animationSequence) return null;
    return animationSequence.steps[animationSequence.currentStepIndex] || null;
  }, [getSequence]);

  const getProgress = useCallback((): number => {
    const animationSequence = getSequence();
    if (!animationSequence || animationSequence.totalDuration === 0) return 0;
    return animationSequence.currentTime / animationSequence.totalDuration;
  }, [getSequence]);

  const getStepsList = useCallback((): { step: AnimationStep; index: number; isCompleted: boolean; isCurrent: boolean }[] => {
    const animationSequence = getSequence();
    if (!animationSequence) return [];
    return animationSequence.steps.map((step, index) => ({
      step,
      index,
      isCompleted: index < animationSequence.currentStepIndex,
      isCurrent: index === animationSequence.currentStepIndex,
    }));
  }, [getSequence]);

  return {
    createDisassemblySequence,
    createAssemblySequence,
    playSequence,
    pauseSequence,
    stopSequence,
    seekTo,
    setSpeed,
    nextStep,
    prevStep,
    stepForward,
    stepBackward,
    jumpToStep,
    getCurrentStep,
    getProgress,
    getStepsList,
    recordStep,
    formatTime,
  };
};
