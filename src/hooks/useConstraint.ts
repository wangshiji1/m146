import { useCallback, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useSimulationStore } from '@/store/useSimulationStore';
import {
  safeMovePart,
  canDisassemble,
  canAssemble,
  getAxisVector,
  clearCollisionCache,
} from '@/utils/constraintUtils';
import type { Part } from '@/types/simulation';

export const useConstraint = () => {
  const { parts, updatePart, addToast } = useSimulationStore();
  const animationRef = useRef<number | null>(null);
  const activeAnimations = useRef<Map<string, boolean>>(new Map());

  const disassemblePart = useCallback(
    (partId: string) => {
      const part = parts.find((p) => p.id === partId);
      if (!part) return;

      const result = canDisassemble(part, parts, part.constraints);
      if (!result.canDisassemble) {
        addToast({
          type: 'warning',
          message: result.reason || '无法拆解该零件',
          duration: 3000,
        });
        return;
      }

      if (activeAnimations.current.has(partId)) return;
      activeAnimations.current.set(partId, true);

      updatePart(partId, { status: 'disassembling' });

      const targetPosition = part.disassembledPosition.clone();
      const targetRotation = part.disassembledRotation.clone();
      const startPosition = part.currentPosition.clone();
      const startRotation = part.currentRotation.clone();

      const duration = 2000;
      const startTime = performance.now();

      const animate = (currentTime: number) => {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const t = 1 - Math.pow(1 - progress, 3);

        const currentPos = startPosition.clone().lerp(targetPosition, t);
        const currentRot = new THREE.Euler(
          startRotation.x + (targetRotation.x - startRotation.x) * t,
          startRotation.y + (targetRotation.y - startRotation.y) * t,
          startRotation.z + (targetRotation.z - startRotation.z) * t,
          startRotation.order
        );

        const validation = safeMovePart(
          part,
          currentPos,
          currentRot,
          part.constraints,
          parts
        );

        updatePart(partId, {
          currentPosition: validation.finalPosition,
          currentRotation: validation.finalRotation,
        });

        if (progress < 1 && validation.success) {
          animationRef.current = requestAnimationFrame(animate);
        } else {
          updatePart(partId, {
            status: 'disassembled',
            currentPosition: validation.finalPosition,
            currentRotation: validation.finalRotation,
          });
          activeAnimations.current.delete(partId);
          clearCollisionCache();

          if (!validation.success) {
            addToast({
              type: 'warning',
              message: '零件运动受阻，已停止在最近有效位置',
              duration: 2000,
            });
          } else {
            addToast({
              type: 'success',
              message: `${part.name} 拆解完成`,
              duration: 2000,
            });
          }
        }
      };

      animationRef.current = requestAnimationFrame(animate);
    },
    [parts, updatePart, addToast]
  );

  const assemblePart = useCallback(
    (partId: string) => {
      const part = parts.find((p) => p.id === partId);
      if (!part) return;

      const result = canAssemble(part);
      if (!result.canAssemble) {
        addToast({
          type: 'warning',
          message: result.reason || '无法组装该零件',
          duration: 3000,
        });
        return;
      }

      if (activeAnimations.current.has(partId)) return;
      activeAnimations.current.set(partId, true);

      updatePart(partId, { status: 'assembling' });

      const targetPosition = part.originalPosition.clone();
      const targetRotation = part.originalRotation.clone();
      const startPosition = part.currentPosition.clone();
      const startRotation = part.currentRotation.clone();

      const duration = 2000;
      const startTime = performance.now();

      const animate = (currentTime: number) => {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const t = 1 - Math.pow(1 - progress, 3);

        const currentPos = startPosition.clone().lerp(targetPosition, t);
        const currentRot = new THREE.Euler(
          startRotation.x + (targetRotation.x - startRotation.x) * t,
          startRotation.y + (targetRotation.y - startRotation.y) * t,
          startRotation.z + (targetRotation.z - startRotation.z) * t,
          startRotation.order
        );

        const validation = safeMovePart(
          part,
          currentPos,
          currentRot,
          part.constraints,
          parts
        );

        updatePart(partId, {
          currentPosition: validation.finalPosition,
          currentRotation: validation.finalRotation,
        });

        if (progress < 1) {
          animationRef.current = requestAnimationFrame(animate);
        } else {
          updatePart(partId, {
            status: 'assembled',
            currentPosition: targetPosition,
            currentRotation: targetRotation,
          });
          activeAnimations.current.delete(partId);
          clearCollisionCache();
          addToast({
            type: 'success',
            message: `${part.name} 组装完成`,
            duration: 2000,
          });
        }
      };

      animationRef.current = requestAnimationFrame(animate);
    },
    [parts, updatePart, addToast]
  );

  const toggleExplodedView = useCallback(
    (exploded: boolean) => {
      const assembledParts = parts.filter(
        (p) => p.status === 'assembled' && p.id !== 'base'
      );

      assembledParts.forEach((part, index) => {
        setTimeout(() => {
          if (exploded) {
            disassemblePart(part.id);
          } else {
            assemblePart(part.id);
          }
        }, index * 100);
      });
    },
    [parts, disassemblePart, assemblePart]
  );

  const createConstraintVisualization = useCallback(
    (part: Part): THREE.Object3D | null => {
      if (!part.mesh || part.constraints.length === 0) return null;

      const group = new THREE.Group();

      part.constraints.forEach((constraint) => {
        const axisVector = getAxisVector(constraint.axis);
        const arrowHelper = new THREE.ArrowHelper(
          axisVector,
          new THREE.Vector3(0, 0, 0),
          2,
          constraint.type === 'translate'
            ? 0x00ff00
            : constraint.type === 'rotate'
            ? 0x0000ff
            : 0xffff00,
          0.2,
          0.1
        );

        if (constraint.type === 'rotate' || constraint.type === 'screw') {
          const torusGeometry = new THREE.TorusGeometry(0.5, 0.02, 8, 32);
          const torusMaterial = new THREE.MeshBasicMaterial({
            color: 0x0000ff,
            transparent: true,
            opacity: 0.6,
          });
          const torus = new THREE.Mesh(torusGeometry, torusMaterial);

          if (constraint.axis === 'x') {
            torus.rotation.y = Math.PI / 2;
          } else if (constraint.axis === 'y') {
            torus.rotation.x = Math.PI / 2;
          }

          group.add(torus);
        }

        group.add(arrowHelper);
      });

      const box = new THREE.Box3().setFromObject(part.mesh);
      const center = new THREE.Vector3();
      box.getCenter(center);
      group.position.copy(center);

      return group;
    },
    []
  );

  useEffect(() => {
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      activeAnimations.current.clear();
      clearCollisionCache();
    };
  }, []);

  return {
    disassemblePart,
    assemblePart,
    toggleExplodedView,
    createConstraintVisualization,
  };
};
