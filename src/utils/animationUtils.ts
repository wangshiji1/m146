import * as THREE from 'three';
import type {
  Part,
  AnimationStep,
  AnimationSequence,
  Constraint,
} from '@/types/simulation';
import { calculateMovementPath } from './constraintUtils';

const generateId = () => Math.random().toString(36).substr(2, 9);

export const easeInOutCubic = (t: number): number => {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

export const easeOutCubic = (t: number): number => {
  return 1 - Math.pow(1 - t, 3);
};

export const easeInCubic = (t: number): number => {
  return t * t * t;
};

export const lerpVector3 = (
  start: THREE.Vector3,
  end: THREE.Vector3,
  t: number,
  easing: (t: number) => number = easeInOutCubic
): THREE.Vector3 => {
  const easedT = easing(t);
  return start.clone().lerp(end, easedT);
};

export const lerpEuler = (
  start: THREE.Euler,
  end: THREE.Euler,
  t: number,
  easing: (t: number) => number = easeInOutCubic
): THREE.Euler => {
  const easedT = easing(t);
  return new THREE.Euler(
    start.x + (end.x - start.x) * easedT,
    start.y + (end.y - start.y) * easedT,
    start.z + (end.z - start.z) * easedT,
    start.order
  );
};

export const interpolateAlongPath = (
  path: { position: THREE.Vector3; rotation: THREE.Euler }[],
  t: number
): { position: THREE.Vector3; rotation: THREE.Euler } => {
  if (path.length === 0) return { position: new THREE.Vector3(), rotation: new THREE.Euler() };
  if (path.length === 1) return { position: path[0].position.clone(), rotation: path[0].rotation.clone() };

  const clampedT = Math.max(0, Math.min(1, t));
  const exactIndex = clampedT * (path.length - 1);
  const lowerIndex = Math.floor(exactIndex);
  const upperIndex = Math.min(lowerIndex + 1, path.length - 1);
  const localT = exactIndex - lowerIndex;

  return {
    position: path[lowerIndex].position.clone().lerp(path[upperIndex].position, localT),
    rotation: lerpEuler(path[lowerIndex].rotation, path[upperIndex].rotation, localT),
  };
};

export const createDisassembleStep = (
  part: Part,
  constraints: Constraint[],
  duration: number = 2000,
  delay: number = 0
): AnimationStep => {
  return {
    id: generateId(),
    partId: part.id,
    action: 'disassemble',
    duration,
    delay,
    constraints: constraints.filter((c) => c.partId === part.id).map((c) => c.id),
    description: `拆解 ${part.name}`,
  };
};

export const createAssembleStep = (
  part: Part,
  constraints: Constraint[],
  duration: number = 2000,
  delay: number = 0
): AnimationStep => {
  return {
    id: generateId(),
    partId: part.id,
    action: 'assemble',
    duration,
    delay,
    constraints: constraints.filter((c) => c.partId === part.id).map((c) => c.id),
    description: `组装 ${part.name}`,
  };
};

export const createAnimationSequence = (
  name: string,
  steps: AnimationStep[]
): AnimationSequence => {
  const totalDuration = steps.reduce(
    (acc, step) => acc + step.duration + step.delay,
    0
  );
  return {
    id: generateId(),
    name,
    steps,
    totalDuration,
    currentStepIndex: 0,
    isPlaying: false,
    speed: 1,
    currentTime: 0,
  };
};

export const generateFullDisassemblySequence = (
  parts: Part[],
  constraints: Constraint[]
): AnimationSequence => {
  const steps: AnimationStep[] = [];
  let delay = 0;

  const leafParts = parts.filter(
    (p) => p.children.length === 0 && p.parentId !== null
  );
  const processedIds = new Set<string>();

  const addPartSteps = (part: Part) => {
    if (processedIds.has(part.id)) return;
    processedIds.add(part.id);

    steps.push(createDisassembleStep(part, constraints, 2000, delay));
    delay += 500;

    if (part.parentId) {
      const parent = parts.find((p) => p.id === part.parentId);
      if (parent) {
        const allChildrenProcessed = parent.children.every((cid) =>
          processedIds.has(cid)
        );
        if (allChildrenProcessed) {
          addPartSteps(parent);
        }
      }
    }
  };

  leafParts.forEach(addPartSteps);

  return createAnimationSequence('完整拆解流程', steps);
};

export const generateFullAssemblySequence = (
  parts: Part[],
  constraints: Constraint[]
): AnimationSequence => {
  const steps: AnimationStep[] = [];
  let delay = 0;

  const rootParts = parts.filter((p) => p.parentId === null);
  const processedIds = new Set<string>();

  const addPartSteps = (part: Part) => {
    if (processedIds.has(part.id)) return;
    processedIds.add(part.id);

    steps.push(createAssembleStep(part, constraints, 2000, delay));
    delay += 500;

    part.children.forEach((childId) => {
      const child = parts.find((p) => p.id === childId);
      if (child) {
        addPartSteps(child);
      }
    });
  };

  rootParts.forEach(addPartSteps);

  return createAnimationSequence('完整组装流程', steps);
};

export const calculateStepProgress = (
  sequence: AnimationSequence,
  currentTime: number
): { stepIndex: number; stepProgress: number } => {
  let accumulatedTime = 0;

  for (let i = 0; i < sequence.steps.length; i++) {
    const step = sequence.steps[i];
    const stepStartTime = accumulatedTime + step.delay;
    const stepEndTime = stepStartTime + step.duration;

    if (currentTime < stepStartTime) {
      return { stepIndex: i, stepProgress: 0 };
    }

    if (currentTime >= stepStartTime && currentTime < stepEndTime) {
      const stepProgress =
        (currentTime - stepStartTime) / step.duration;
      return { stepIndex: i, stepProgress };
    }

    accumulatedTime = stepEndTime;
  }

  return {
    stepIndex: sequence.steps.length - 1,
    stepProgress: 1,
  };
};

export const getPartTransformAtTime = (
  part: Part,
  action: 'disassemble' | 'assemble',
  progress: number,
  constraints: Constraint[]
): { position: THREE.Vector3; rotation: THREE.Euler } => {
  const startPos =
    action === 'disassemble'
      ? part.originalPosition.clone()
      : part.disassembledPosition.clone();
  const endPos =
    action === 'disassemble'
      ? part.disassembledPosition.clone()
      : part.originalPosition.clone();

  const startRot =
    action === 'disassemble'
      ? part.originalRotation.clone()
      : new THREE.Euler(
          part.originalRotation.x,
          part.originalRotation.y + Math.PI * 4,
          part.originalRotation.z,
          part.originalRotation.order
        );
  const endRot =
    action === 'disassemble'
      ? new THREE.Euler(
          part.originalRotation.x,
          part.originalRotation.y + Math.PI * 4,
          part.originalRotation.z,
          part.originalRotation.order
        )
      : part.originalRotation.clone();

  const partConstraints = constraints.filter((c) => c.partId === part.id);
  const path = calculateMovementPath(startPos, endPos, startRot, endRot, partConstraints, 50);
  const transform = interpolateAlongPath(path, progress);

  return transform;
};

export const formatTime = (ms: number): string => {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${remainingSeconds
    .toString()
    .padStart(2, '0')}`;
};
