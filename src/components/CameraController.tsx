import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useSimulationStore } from '@/store/useSimulationStore';
import { useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { updateVisibility } from '@/utils/performanceUtils';

export const CameraController: React.FC = () => {
  const { camera, gl } = useThree();
  const controlsRef = useRef<any>(null);

  const { viewState, updateViewState, getPartById, parts } = useSimulationStore();

  const viewStateRef = useRef(viewState);
  viewStateRef.current = viewState;

  const cameraRef = useRef(camera);
  cameraRef.current = camera;

  const partsRef = useRef(parts);
  partsRef.current = parts;

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (
      viewStateRef.current.cameraMode !== 'firstPerson' ||
      viewStateRef.current.isLocked
    )
      return;

    const moveSpeed = 0.3;
    const direction = new THREE.Vector3();
    const right = new THREE.Vector3();

    cameraRef.current.getWorldDirection(direction);
    direction.y = 0;
    direction.normalize();

    right.crossVectors(direction, new THREE.Vector3(0, 1, 0)).normalize();

    switch (e.key.toLowerCase()) {
      case 'w':
        cameraRef.current.position.addScaledVector(direction, moveSpeed);
        break;
      case 's':
        cameraRef.current.position.addScaledVector(direction, -moveSpeed);
        break;
      case 'a':
        cameraRef.current.position.addScaledVector(right, -moveSpeed);
        break;
      case 'd':
        cameraRef.current.position.addScaledVector(right, moveSpeed);
        break;
      case 'q':
        cameraRef.current.position.y -= moveSpeed;
        break;
      case 'e':
        cameraRef.current.position.y += moveSpeed;
        break;
    }

    updateViewState({ cameraPosition: cameraRef.current.position.clone() });
  }, [updateViewState]);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (
      viewStateRef.current.cameraMode !== 'firstPerson' ||
      viewStateRef.current.isLocked ||
      !document.pointerLockElement
    )
      return;

    const sensitivity = 0.002;
    cameraRef.current.rotation.y -= e.movementX * sensitivity;
    cameraRef.current.rotation.x -= e.movementY * sensitivity;
    cameraRef.current.rotation.x = Math.max(
      -Math.PI / 2,
      Math.min(Math.PI / 2, cameraRef.current.rotation.x)
    );
  }, []);

  useEffect(() => {
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = viewState.fieldOfView;
      camera.updateProjectionMatrix();
    }
  }, [viewState.fieldOfView, camera]);

  useEffect(() => {
    if (viewState.shouldReset && controlsRef.current) {
      const target = new THREE.Vector3(0, 0, 0);
      const position = new THREE.Vector3(8, 8, 8);

      camera.position.copy(position);
      camera.lookAt(target);

      controlsRef.current.target.copy(target);
      controlsRef.current.update();

      updateViewState({
        cameraPosition: position.clone(),
        cameraTarget: target.clone(),
        shouldReset: false,
      });
    }
  }, [viewState.shouldReset, camera, updateViewState]);

  useEffect(() => {
    if (viewState.zoomDelta !== 0 && camera instanceof THREE.PerspectiveCamera) {
      const direction = new THREE.Vector3();
      camera.getWorldDirection(direction);
      camera.position.addScaledVector(direction, viewState.zoomDelta);
      updateViewState({
        cameraPosition: camera.position.clone(),
        zoomDelta: 0,
      });
    }
  }, [viewState.zoomDelta, camera, updateViewState]);

  useEffect(() => {
    if (
      (viewState.panDelta.x !== 0 || viewState.panDelta.y !== 0) &&
      camera instanceof THREE.PerspectiveCamera
    ) {
      const direction = new THREE.Vector3();
      const right = new THREE.Vector3();

      camera.getWorldDirection(direction);
      right.crossVectors(direction, camera.up).normalize();

      camera.position.addScaledVector(right, -viewState.panDelta.x);
      camera.position.y += viewState.panDelta.y;

      updateViewState({
        cameraPosition: camera.position.clone(),
        panDelta: { x: 0, y: 0 },
      });
    }
  }, [viewState.panDelta, camera, updateViewState]);

  useEffect(() => {
    if (viewState.orbitTarget && controlsRef.current) {
      controlsRef.current.target.copy(viewState.orbitTarget);
      controlsRef.current.update();
      camera.lookAt(viewState.orbitTarget);
    }
  }, [viewState.orbitTarget, camera]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousemove', handleMouseMove);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, [handleKeyDown, handleMouseMove]);

  useFrame((state, delta) => {
    const vs = viewStateRef.current;

    if (vs.cameraMode === 'follow' && vs.followPartId) {
      const part = getPartById(vs.followPartId);
      if (part && part.mesh) {
        const partPos = new THREE.Vector3();
        part.mesh.getWorldPosition(partPos);

        const offset = new THREE.Vector3(2, 2, 2);
        const cameraPos = partPos.clone().add(offset);

        camera.position.lerp(cameraPos, 0.1);
        camera.lookAt(partPos);

        updateViewState({
          cameraPosition: camera.position.clone(),
          cameraTarget: partPos.clone(),
        });
      }
    }

    if (vs.cameraMode === 'orbit' && controlsRef.current) {
      controlsRef.current.enabled = !vs.isLocked;
    }

    if (vs.cameraMode !== 'orbit' && controlsRef.current) {
      controlsRef.current.enabled = false;
    }

    if (partsRef.current.length > 0 && vs.cameraMode === 'orbit') {
      updateVisibility(partsRef.current, camera, true);
    }
  });

  return (
    <>
      {viewState.cameraMode === 'orbit' && (
        <OrbitControls
          ref={controlsRef}
          enableDamping
          dampingFactor={0.05}
          minDistance={2}
          maxDistance={30}
          enabled={!viewState.isLocked}
        />
      )}
    </>
  );
};
