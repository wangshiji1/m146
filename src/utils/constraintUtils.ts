import * as THREE from 'three';
import type { Part, Constraint, Axis } from '@/types/simulation';

const collisionCache = new Map<string, boolean>();

export const checkCollision = (
  partA: Part,
  partB: Part,
  threshold: number = 0.05
): boolean => {
  if (!partA.mesh || !partB.mesh) return false;

  const cacheKey = `${partA.id}_${partB.id}`;
  if (collisionCache.has(cacheKey)) {
    return collisionCache.get(cacheKey)!;
  }

  const boxA = new THREE.Box3().setFromObject(partA.mesh);
  const boxB = new THREE.Box3().setFromObject(partB.mesh);

  if (!boxA.intersectsBox(boxB)) {
    collisionCache.set(cacheKey, false);
    return false;
  }

  const centerA = new THREE.Vector3();
  const centerB = new THREE.Vector3();
  boxA.getCenter(centerA);
  boxB.getCenter(centerB);

  const sizeA = new THREE.Vector3();
  const sizeB = new THREE.Vector3();
  boxA.getSize(sizeA);
  boxB.getSize(sizeB);

  const overlapX = (sizeA.x + sizeB.x) / 2 - Math.abs(centerA.x - centerB.x);
  const overlapY = (sizeA.y + sizeB.y) / 2 - Math.abs(centerA.y - centerB.y);
  const overlapZ = (sizeA.z + sizeB.z) / 2 - Math.abs(centerA.z - centerB.z);

  const minOverlap = Math.min(overlapX, overlapY, overlapZ);

  const hasCollision = minOverlap > threshold;

  collisionCache.set(cacheKey, hasCollision);
  return hasCollision;
};

export const checkAllCollisions = (
  part: Part,
  allParts: Part[],
  threshold: number = 0.05
): Part[] => {
  const collisions: Part[] = [];
  allParts.forEach((otherPart) => {
    if (
      otherPart.id !== part.id &&
      otherPart.status === 'assembled' &&
      checkCollision(part, otherPart, threshold)
    ) {
      collisions.push(otherPart);
    }
  });
  return collisions;
};

export const checkCollisionWithPosition = (
  part: Part,
  testPosition: THREE.Vector3,
  testRotation: THREE.Euler,
  allParts: Part[],
  threshold: number = 0.05
): { hasCollision: boolean; overlappingPart: Part | null } => {
  const originalPosition = part.currentPosition.clone();
  const originalRotation = part.currentRotation.clone();

  if (part.mesh) {
    part.mesh.position.copy(testPosition);
    part.mesh.rotation.copy(testRotation);
  }

  let hasCollision = false;
  let overlappingPart: Part | null = null;

  for (const otherPart of allParts) {
    if (otherPart.id === part.id || otherPart.status !== 'assembled') continue;

    if (checkCollision(part, otherPart, threshold)) {
      hasCollision = true;
      overlappingPart = otherPart;
      break;
    }
  }

  if (part.mesh) {
    part.mesh.position.copy(originalPosition);
    part.mesh.rotation.copy(originalRotation);
  }

  return { hasCollision, overlappingPart };
};

export const validateMovement = (
  part: Part,
  targetPosition: THREE.Vector3,
  targetRotation: THREE.Euler,
  constraints: Constraint[],
  allParts: Part[],
  useCollisionCheck: boolean = true
): { valid: boolean; message: string } => {
  const partConstraints = constraints.filter((c) => c.partId === part.id);

  for (const constraint of partConstraints) {
    const delta = new THREE.Vector3().subVectors(
      targetPosition,
      part.originalPosition
    );

    const axisIndex = { x: 0, y: 1, z: 2 }[constraint.axis];
    const movement = delta.getComponent(axisIndex);

    if (constraint.type === 'translate') {
      if (movement < constraint.minLimit || movement > constraint.maxLimit) {
        return {
          valid: false,
          message: `运动超出限制范围 [${constraint.minLimit.toFixed(2)}, ${constraint.maxLimit.toFixed(2)}]`,
        };
      }
    } else if (constraint.type === 'rotate') {
      const rotationComponents = [targetRotation.x, targetRotation.y, targetRotation.z];
      const rotationMovement = rotationComponents[axisIndex];
      if (rotationMovement < constraint.minLimit || rotationMovement > constraint.maxLimit) {
        return {
          valid: false,
          message: `旋转超出限制范围 [${constraint.minLimit.toFixed(2)}, ${constraint.maxLimit.toFixed(2)}]`,
        };
      }
    } else if (constraint.type === 'screw') {
      const linearMovement = delta.getComponent(axisIndex);
      const expectedRotation = linearMovement * (Math.PI * 2);
      const rotationComponents = [targetRotation.x, targetRotation.y, targetRotation.z];
      const currentRotation = rotationComponents[axisIndex];
      if (Math.abs(currentRotation - expectedRotation) > 0.05) {
        return {
          valid: false,
          message: '螺纹运动不匹配，旋转与位移需同步',
        };
      }
    }
  }

  if (useCollisionCheck) {
    const collisionResult = checkCollisionWithPosition(
      part,
      targetPosition,
      targetRotation,
      allParts
    );
    if (collisionResult.hasCollision) {
      return {
        valid: false,
        message: `与零件 ${collisionResult.overlappingPart?.name || '未知'} 发生碰撞`,
      };
    }
  }

  return { valid: true, message: '运动有效' };
};

export const getAvailableDOF = (
  part: Part,
  constraints: Constraint[]
): { translate: boolean[]; rotate: boolean[] } => {
  const partConstraints = constraints.filter((c) => c.partId === part.id);
  const translate = [true, true, true];
  const rotate = [true, true, true];

  partConstraints.forEach((constraint) => {
    const axisIndex = { x: 0, y: 1, z: 2 }[constraint.axis];
    if (constraint.type === 'translate' || constraint.type === 'screw') {
      translate[axisIndex] = constraint.minLimit !== constraint.maxLimit;
    }
    if (constraint.type === 'rotate' || constraint.type === 'screw') {
      rotate[axisIndex] = constraint.minLimit !== constraint.maxLimit;
    }
  });

  return { translate, rotate };
};

export const calculateMovementPath = (
  startPos: THREE.Vector3,
  endPos: THREE.Vector3,
  startRot: THREE.Euler,
  endRot: THREE.Euler,
  constraints: Constraint[],
  steps: number = 30
): { position: THREE.Vector3; rotation: THREE.Euler }[] => {
  const path: { position: THREE.Vector3; rotation: THREE.Euler }[] = [];

  if (constraints.length === 0) {
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const pos = startPos.clone().lerp(endPos, t);
      const rot = new THREE.Euler(
        startRot.x + (endRot.x - startRot.x) * t,
        startRot.y + (endRot.y - startRot.y) * t,
        startRot.z + (endRot.z - startRot.z) * t,
        startRot.order
      );
      path.push({ position: pos, rotation: rot });
    }
    return path;
  }

  const mainConstraint = constraints[0];
  const axisIndex = { x: 0, y: 1, z: 2 }[mainConstraint.axis];

  const startVal = startPos.getComponent(axisIndex);
  const endVal = endPos.getComponent(axisIndex);

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const pos = startPos.clone();
    pos.setComponent(axisIndex, startVal + (endVal - startVal) * t);

    const rot = new THREE.Euler().copy(startRot);

    if (mainConstraint.type === 'screw') {
      const rotComponents = [rot.x, rot.y, rot.z];
      const totalRotation = (endVal - startVal) * Math.PI * 2;
      rotComponents[axisIndex] = startRot.x + totalRotation * t;
      rot.x = rotComponents[0];
      rot.y = rotComponents[1];
      rot.z = rotComponents[2];
    }

    path.push({ position: pos, rotation: rot });
  }

  return path;
};

export const applyConstraintToMovement = (
  currentPos: THREE.Vector3,
  targetPos: THREE.Vector3,
  currentRot: THREE.Euler,
  targetRot: THREE.Euler,
  constraint: Constraint
): { position: THREE.Vector3; rotation: THREE.Euler } => {
  const resultPos = currentPos.clone();
  const resultRot = currentRot.clone();
  const axisIndex = { x: 0, y: 1, z: 2 }[constraint.axis];

  if (constraint.type === 'translate' || constraint.type === 'detach') {
    const targetVal = targetPos.getComponent(axisIndex);
    const clampedVal = Math.max(
      constraint.minLimit,
      Math.min(constraint.maxLimit, targetVal)
    );
    resultPos.setComponent(axisIndex, clampedVal);
  } else if (constraint.type === 'rotate') {
    const rotationComponents = [targetRot.x, targetRot.y, targetRot.z];
    const targetRotVal = rotationComponents[axisIndex];
    const clampedRot = Math.max(
      constraint.minLimit,
      Math.min(constraint.maxLimit, targetRotVal)
    );
    const resultRotComponents = [resultRot.x, resultRot.y, resultRot.z];
    resultRotComponents[axisIndex] = clampedRot;
    resultRot.x = resultRotComponents[0];
    resultRot.y = resultRotComponents[1];
    resultRot.z = resultRotComponents[2];
  } else if (constraint.type === 'screw') {
    const linearDelta =
      targetPos.getComponent(axisIndex) - currentPos.getComponent(axisIndex);
    const clampedDelta = Math.max(
      constraint.minLimit,
      Math.min(constraint.maxLimit, linearDelta)
    );
    resultPos.setComponent(
      axisIndex,
      currentPos.getComponent(axisIndex) + clampedDelta
    );
    const rotationDelta = clampedDelta * Math.PI * 2;
    const rotComponents = [resultRot.x, resultRot.y, resultRot.z];
    rotComponents[axisIndex] += rotationDelta;
    resultRot.x = rotComponents[0];
    resultRot.y = rotComponents[1];
    resultRot.z = rotComponents[2];
  }

  return { position: resultPos, rotation: resultRot };
};

export const getAxisVector = (axis: Axis): THREE.Vector3 => {
  switch (axis) {
    case 'x':
      return new THREE.Vector3(1, 0, 0);
    case 'y':
      return new THREE.Vector3(0, 1, 0);
    case 'z':
      return new THREE.Vector3(0, 0, 1);
  }
};

export const canDisassemble = (
  part: Part,
  allParts: Part[],
  constraints: Constraint[]
): { canDisassemble: boolean; reason?: string } => {
  if (part.status !== 'assembled') {
    return { canDisassemble: false, reason: '零件已被拆解或正在运动中' };
  }

  const partConstraints = constraints.filter((c) => c.partId === part.id);
  if (partConstraints.length === 0) {
    return { canDisassemble: true };
  }

  for (const constraint of partConstraints) {
    for (const collisionPartId of constraint.collisionParts) {
      const collisionPart = allParts.find((p) => p.id === collisionPartId);
      if (collisionPart && collisionPart.status === 'assembled') {
        return {
          canDisassemble: false,
          reason: `需先拆解零件: ${collisionPart.name}`,
        };
      }
    }
  }

  return { canDisassemble: true };
};

export const canAssemble = (
  part: Part
): { canAssemble: boolean; reason?: string } => {
  if (part.status !== 'disassembled') {
    return { canAssemble: false, reason: '零件未处于拆解状态' };
  }
  return { canAssemble: true };
};

export const clearCollisionCache = (): void => {
  collisionCache.clear();
};

export const safeMovePart = (
  part: Part,
  targetPosition: THREE.Vector3,
  targetRotation: THREE.Euler,
  constraints: Constraint[],
  allParts: Part[]
): { success: boolean; finalPosition: THREE.Vector3; finalRotation: THREE.Euler } => {
  const startPosition = part.currentPosition.clone();
  const startRotation = part.currentRotation.clone();

  let currentPosition = startPosition.clone();
  let currentRotation = startRotation.clone();
  let success = true;

  const path = calculateMovementPath(
    startPosition,
    targetPosition,
    startRotation,
    targetRotation,
    constraints,
    20
  );

  for (let i = 0; i < path.length; i++) {
    const step = path[i];
    const validation = validateMovement(
      part,
      step.position,
      step.rotation,
      constraints,
      allParts,
      true
    );

    if (!validation.valid) {
      success = false;
      break;
    }

    currentPosition.copy(step.position);
    currentRotation.copy(step.rotation);
  }

  return {
    success,
    finalPosition: currentPosition,
    finalRotation: currentRotation,
  };
};
