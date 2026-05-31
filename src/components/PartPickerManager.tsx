import { useThree } from '@react-three/fiber';
import { useSimulationStore } from '@/store/useSimulationStore';
import { useCallback, useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { Part } from '@/types/simulation';

export const PartPickerManager: React.FC = () => {
  const { camera } = useThree();
  const raycaster = useRef(new THREE.Raycaster());
  const mouse = useRef(new THREE.Vector2());

  const {
    parts,
    selectedPartId,
    hoveredPartId,
    focusPartId,
    updatePart,
    updateViewState,
    setHoveredPartId,
    setFocusPartId,
    setSelectedPartId,
    addToast,
  } = useSimulationStore();

  const partsRef = useRef(parts);
  partsRef.current = parts;

  const cameraRef = useRef(camera);
  cameraRef.current = camera;

  const updateMousePosition = useCallback(
    (event: globalThis.MouseEvent | globalThis.PointerEvent) => {
      const rect = (event.target as HTMLElement).getBoundingClientRect();
      mouse.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.current.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    },
    []
  );

  const pickPart = useCallback((): Part | null => {
    raycaster.current.setFromCamera(mouse.current, cameraRef.current);

    const meshes: THREE.Object3D[] = [];
    partsRef.current.forEach((part) => {
      if (part.mesh && part.mesh.visible) {
        part.mesh.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            meshes.push(child);
          }
        });
      }
    });

    const intersects = raycaster.current.intersectObjects(meshes, true);

    if (intersects.length > 0) {
      let intersectedMesh = intersects[0].object;
      while (
        intersectedMesh.parent &&
        !partsRef.current.find((p) => p.mesh === intersectedMesh)
      ) {
        intersectedMesh = intersectedMesh.parent;
      }

      const pickedPart = partsRef.current.find((p) => p.mesh === intersectedMesh);
      return pickedPart || null;
    }

    return null;
  }, []);

  const highlightPart = useCallback(
    (part: Part | null) => {
      partsRef.current.forEach((p) => {
        if (p.mesh && p.mesh instanceof THREE.Mesh) {
          const material = p.mesh.material as THREE.MeshStandardMaterial;
          if (material.emissive) {
            if (p.id === selectedPartId) {
              material.emissive.setHex(0x06b6d4);
              material.emissiveIntensity = 0.5;
            } else if (part && p.id === part.id) {
              material.emissive.setHex(0xfbbf24);
              material.emissiveIntensity = 0.3;
            } else {
              material.emissive.setHex(0x000000);
              material.emissiveIntensity = 0;
            }
          }
        } else if (p.mesh) {
          p.mesh.traverse((child) => {
            if (child instanceof THREE.Mesh) {
              const material = child.material as THREE.MeshStandardMaterial;
              if (material.emissive) {
                if (p.id === selectedPartId) {
                  material.emissive.setHex(0x06b6d4);
                  material.emissiveIntensity = 0.5;
                } else if (part && p.id === part.id) {
                  material.emissive.setHex(0xfbbf24);
                  material.emissiveIntensity = 0.3;
                } else {
                  material.emissive.setHex(0x000000);
                  material.emissiveIntensity = 0;
                }
              }
            }
          });
        }
      });

      if (part) {
        setHoveredPartId(part.id);
        updatePart(part.id, { isHighlighted: true });
      } else {
        setHoveredPartId(null);
        partsRef.current.forEach((p) => {
          if (p.isHighlighted) {
            updatePart(p.id, { isHighlighted: false });
          }
        });
      }
    },
    [selectedPartId, updatePart, setHoveredPartId]
  );

  const selectPart = useCallback(
    (part: Part | null) => {
      if (part) {
        setSelectedPartId(part.id);
        addToast({
          type: 'info',
          message: `已选中: ${part.name}`,
          duration: 2000,
        });
      } else {
        setSelectedPartId(null);
      }
    },
    [setSelectedPartId, addToast]
  );

  const focusOnPart = useCallback(
    (partId: string) => {
      const part = partsRef.current.find((p) => p.id === partId);
      if (part && part.mesh) {
        selectPart(part);
        const box = new THREE.Box3().setFromObject(part.mesh);
        const center = new THREE.Vector3();
        box.getCenter(center);

        const size = new THREE.Vector3();
        box.getSize(size);
        const maxDim = Math.max(size.x, size.y, size.z);
        const distance = maxDim * 3;

        const newPosition = new THREE.Vector3(
          center.x + distance,
          center.y + distance,
          center.z + distance
        );

        cameraRef.current.position.copy(newPosition);
        cameraRef.current.lookAt(center);

        updateViewState({
          orbitTarget: center.clone(),
        });
      }
    },
    [selectPart, updateViewState]
  );

  useEffect(() => {
    if (focusPartId) {
      focusOnPart(focusPartId);
      setFocusPartId(null);
    }
  }, [focusPartId, focusOnPart, setFocusPartId]);

  useEffect(() => {
    highlightPart(null);
  }, [selectedPartId, highlightPart]);

  const handlePointerMove = useCallback(
    (e: any) => {
      updateMousePosition(e.nativeEvent);
      const hoveredPart = pickPart();
      highlightPart(hoveredPart);
    },
    [updateMousePosition, pickPart, highlightPart]
  );

  const handleClick = useCallback(
    (e: any) => {
      updateMousePosition(e.nativeEvent);
      const clickedPart = pickPart();
      selectPart(clickedPart);
    },
    [updateMousePosition, pickPart, selectPart]
  );

  return (
    <group
      onPointerMove={handlePointerMove}
      onClick={handleClick}
    />
  );
};
