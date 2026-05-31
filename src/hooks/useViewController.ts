import { useCallback, useEffect } from 'react';
import * as THREE from 'three';
import { useSimulationStore } from '@/store/useSimulationStore';
import type { CameraMode } from '@/types/simulation';

export const useViewController = () => {
  const {
    viewState,
    updateViewState,
    getPartById,
    addToast,
  } = useSimulationStore();

  const setCameraMode = useCallback(
    (mode: CameraMode) => {
      updateViewState({ cameraMode: mode });

      if (mode === 'orbit') {
        addToast({
          type: 'info',
          message: '已切换到轨道视角模式',
          duration: 2000,
        });
      } else if (mode === 'firstPerson') {
        addToast({
          type: 'info',
          message: '已切换到第一人称视角模式，使用WASD移动，鼠标控制方向',
          duration: 3000,
        });
      } else if (mode === 'follow') {
        addToast({
          type: 'info',
          message: '已切换到跟随视角模式，请选择要跟随的零件',
          duration: 3000,
        });
      }
    },
    [updateViewState, addToast]
  );

  const setFollowTarget = useCallback(
    (partId: string | null) => {
      updateViewState({ followPartId: partId });
      if (partId) {
        const part = getPartById(partId);
        if (part) {
          addToast({
            type: 'info',
            message: `已锁定视角跟随: ${part.name}`,
            duration: 2000,
          });
        }
      }
    },
    [updateViewState, getPartById, addToast]
  );

  const lockView = useCallback(
    (lock: boolean) => {
      updateViewState({ isLocked: lock });
      addToast({
        type: 'info',
        message: lock ? '视角已锁定' : '视角已解锁',
        duration: 2000,
      });
    },
    [updateViewState, addToast]
  );

  const resetView = useCallback(() => {
    updateViewState({
      cameraMode: 'orbit',
      followPartId: null,
      isLocked: false,
      shouldReset: true,
    });

    addToast({
      type: 'info',
      message: '视角已重置',
      duration: 2000,
    });
  }, [updateViewState, addToast]);

  const setFieldOfView = useCallback(
    (fov: number) => {
      updateViewState({ fieldOfView: Math.max(20, Math.min(100, fov)) });
    },
    [updateViewState]
  );

  const zoomIn = useCallback(() => {
    updateViewState({ zoomDelta: 1 });
  }, [updateViewState]);

  const zoomOut = useCallback(() => {
    updateViewState({ zoomDelta: -1 });
  }, [updateViewState]);

  const panLeft = useCallback(() => {
    updateViewState({ panDelta: { x: -1, y: 0 } });
  }, [updateViewState]);

  const panRight = useCallback(() => {
    updateViewState({ panDelta: { x: 1, y: 0 } });
  }, [updateViewState]);

  const moveUp = useCallback(() => {
    updateViewState({ panDelta: { x: 0, y: 1 } });
  }, [updateViewState]);

  const moveDown = useCallback(() => {
    updateViewState({ panDelta: { x: 0, y: -1 } });
  }, [updateViewState]);

  const setOrbitTarget = useCallback(
    (target: THREE.Vector3) => {
      updateViewState({ orbitTarget: target.clone() });
    },
    [updateViewState]
  );

  const updateFirstPerson = useCallback(
    (position: THREE.Vector3, rotation: THREE.Euler) => {
      updateViewState({
        cameraPosition: position.clone(),
        cameraRotation: rotation.clone(),
      });
    },
    [updateViewState]
  );

  const togglePointerLock = useCallback(() => {
    if (viewState.cameraMode !== 'firstPerson') return;

    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
  }, [viewState.cameraMode]);

  useEffect(() => {
    if (viewState.zoomDelta !== 0) {
      updateViewState({ zoomDelta: 0 });
    }
    if (viewState.panDelta && (viewState.panDelta.x !== 0 || viewState.panDelta.y !== 0)) {
      updateViewState({ panDelta: { x: 0, y: 0 } });
    }
    if (viewState.shouldReset) {
      updateViewState({ shouldReset: false });
    }
  }, [viewState.zoomDelta, viewState.panDelta, viewState.shouldReset, updateViewState]);

  return {
    viewState,
    setCameraMode,
    setFollowTarget,
    lockView,
    resetView,
    setFieldOfView,
    zoomIn,
    zoomOut,
    panLeft,
    panRight,
    moveUp,
    moveDown,
    setOrbitTarget,
    updateFirstPerson,
    togglePointerLock,
  };
};
