import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Part, Constraint } from '@/types/simulation';

const generateId = () => Math.random().toString(36).substr(2, 9);

export const loadGLTFModel = async (
  url: string,
  onProgress?: (progress: number) => void
): Promise<THREE.Group> => {
  const loader = new GLTFLoader();
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        const model = gltf.scene;
        model.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.castShadow = true;
            child.receiveShadow = true;
            if (Array.isArray(child.material)) {
              child.material.forEach((m) => {
                const mat = m as THREE.MeshStandardMaterial;
                mat.needsUpdate = true;
              });
            } else {
              const mat = child.material as THREE.MeshStandardMaterial;
              mat.needsUpdate = true;
            }
          }
        });
        resolve(model);
      },
      (xhr) => {
        if (xhr.total > 0 && onProgress) {
          onProgress((xhr.loaded / xhr.total) * 100);
        }
      },
      (error) => reject(error)
    );
  });
};

export const parsePartsFromModel = (
  root: THREE.Group,
  parentId: string | null = null
): Part[] => {
  const parts: Part[] = [];
  const partNameMap = new Map<string, number>();

  const traverse = (node: THREE.Object3D, parent: string | null) => {
    if (node instanceof THREE.Mesh || node.children.length > 0) {
      const baseName = node.name || `part_${generateId()}`;
      const count = partNameMap.get(baseName) || 0;
      const uniqueName = count > 0 ? `${baseName}_${count}` : baseName;
      partNameMap.set(baseName, count + 1);

      const partId = generateId();
      const originalPos = node.position.clone();
      const originalRot = node.rotation.clone();

      const direction = new THREE.Vector3()
        .subVectors(originalPos, new THREE.Vector3(0, 0, 0))
        .normalize();
      const disassembledPos = originalPos
        .clone()
        .add(direction.multiplyScalar(2 + Math.random() * 2));

      const childrenIds: string[] = [];

      const part: Part = {
        id: partId,
        name: uniqueName,
        parentId: parent,
        children: childrenIds,
        mesh: node,
        originalPosition: originalPos.clone(),
        originalRotation: originalRot.clone(),
        currentPosition: originalPos.clone(),
        currentRotation: originalRot.clone(),
        disassembledPosition: disassembledPos,
        disassembledRotation: originalRot.clone(),
        status: 'assembled',
        constraints: [],
        material: node instanceof THREE.Mesh ? node.material : null,
        isSelected: false,
        isHighlighted: false,
      };

      parts.push(part);

      node.children.forEach((child) => {
        const childParts = traverse(child, partId);
        childParts.forEach((cp) => {
          if (!childrenIds.includes(cp.id)) {
            childrenIds.push(cp.id);
          }
        });
        parts.push(...childParts);
      });

      return [part];
    }
    return [];
  };

  root.children.forEach((child) => {
    traverse(child, parentId);
  });

  return parts;
};

export const generateDefaultConstraints = (parts: Part[]): Constraint[] => {
  const constraints: Constraint[] = [];

  parts.forEach((part) => {
    if (part.parentId) {
      const constraint: Constraint = {
        id: generateId(),
        partId: part.id,
        type: 'translate',
        axis: 'y',
        minLimit: 0,
        maxLimit: 3,
        targetPosition: part.disassembledPosition.clone(),
        collisionParts: parts
          .filter((p) => p.id !== part.id && p.parentId !== part.id)
          .slice(0, 5)
          .map((p) => p.id),
      };
      constraints.push(constraint);

      const rotateConstraint: Constraint = {
        id: generateId(),
        partId: part.id,
        type: 'rotate',
        axis: 'z',
        minLimit: 0,
        maxLimit: Math.PI * 2,
        collisionParts: [],
      };
      constraints.push(rotateConstraint);
    }
  });

  return constraints;
};

export const buildPartTree = (parts: Part[]): Part[] => {
  const partMap = new Map<string, Part>();
  parts.forEach((p) => partMap.set(p.id, { ...p }));

  const rootParts: Part[] = [];
  partMap.forEach((part) => {
    if (!part.parentId) {
      rootParts.push(part);
    } else {
      const parent = partMap.get(part.parentId);
      if (parent && !parent.children.includes(part.id)) {
        parent.children.push(part.id);
      }
    }
  });

  return Array.from(partMap.values());
};

export const applyMaterialToPart = (
  part: Part,
  material: THREE.Material
): void => {
  if (part.mesh instanceof THREE.Mesh) {
    part.mesh.material = material;
    part.material = material;
  }
};

export const clonePartMaterial = (
  material: THREE.Material | THREE.Material[] | null
): THREE.Material | THREE.Material[] | null => {
  if (!material) return null;
  if (Array.isArray(material)) {
    return material.map((m) => m.clone());
  }
  return material.clone();
};

export const getPartWorldPosition = (part: Part): THREE.Vector3 => {
  const worldPos = new THREE.Vector3();
  if (part.mesh) {
    part.mesh.getWorldPosition(worldPos);
  } else {
    worldPos.copy(part.currentPosition);
  }
  return worldPos;
};
