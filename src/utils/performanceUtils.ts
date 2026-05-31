import * as THREE from 'three';
import { MeshBVH, StaticGeometryGenerator } from 'three-mesh-bvh';
import type { Part } from '@/types/simulation';

export interface OptimizedPart {
  id: string;
  mesh: THREE.Object3D;
  bvh: MeshBVH | null;
  boundingBox: THREE.Box3;
  boundingSphere: THREE.Sphere;
  isVisible: boolean;
  lod: THREE.LOD | null;
}

const optimizedPartsCache = new Map<string, OptimizedPart>();

export const optimizeGeometry = (geometry: THREE.BufferGeometry): THREE.BufferGeometry => {
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const positionAttr = geometry.getAttribute('position');
  if (positionAttr && positionAttr.count > 0) {
    geometry = geometry.clone();
    geometry.deleteAttribute('normal');
    geometry.deleteAttribute('uv');
    geometry.deleteAttribute('uv2');
    geometry.computeVertexNormals();
  }

  return geometry;
};

export const createBVH = (mesh: THREE.Mesh): MeshBVH | null => {
  if (!mesh.geometry) return null;

  try {
    const geometry = mesh.geometry.index
      ? mesh.geometry
      : mesh.geometry.clone().toNonIndexed();

    return new MeshBVH(geometry as THREE.BufferGeometry, {
      strategy: 0,
      maxLeafTris: 10,
    });
  } catch (e) {
    console.warn('Failed to create BVH:', e);
    return null;
  }
};

export const createLOD = (
  mesh: THREE.Mesh,
  distances: number[] = [5, 15, 30]
): THREE.LOD => {
  const lod = new THREE.LOD();
  const originalGeometry = mesh.geometry;
  const originalMaterial = mesh.material;

  lod.addLevel(mesh, distances[0]);

  distances.slice(1).forEach((distance, index) => {
    const simplifiedMesh = mesh.clone();
    const simplifyFactor = 1 - (index + 1) * 0.25;

    if (simplifiedMesh.material instanceof THREE.MeshStandardMaterial) {
      (simplifiedMesh.material as THREE.MeshStandardMaterial).flatShading = true;
    }

    lod.addLevel(simplifiedMesh, distance);
  });

  return lod;
};

export const frustumCulling = (
  parts: Part[],
  camera: THREE.Camera,
  threshold: number = 1.2
): Set<string> => {
  const frustum = new THREE.Frustum();
  const matrix = new THREE.Matrix4().multiplyMatrices(
    camera.projectionMatrix,
    camera.matrixWorldInverse
  );
  frustum.setFromProjectionMatrix(matrix);

  const visibleParts = new Set<string>();

  parts.forEach((part) => {
    if (!part.mesh) return;

    const sphere = new THREE.Sphere();
    const box = new THREE.Box3().setFromObject(part.mesh);
    box.getBoundingSphere(sphere);
    sphere.radius *= threshold;

    if (frustum.intersectsSphere(sphere)) {
      visibleParts.add(part.id);
    }
  });

  return visibleParts;
};

export const batchMaterials = (
  meshes: THREE.Mesh[]
): Map<string, THREE.Mesh[]> => {
  const materialGroups = new Map<string, THREE.Mesh[]>();

  meshes.forEach((mesh) => {
    const material = mesh.material;
    const firstMaterial = Array.isArray(material) ? material[0] : material;
    const materialKey = firstMaterial
      ? JSON.stringify({
          type: firstMaterial.type,
          color: (firstMaterial as any).color?.getHex(),
          metalness: (firstMaterial as any).metalness,
          roughness: (firstMaterial as any).roughness,
        })
      : 'default';

    if (!materialGroups.has(materialKey)) {
      materialGroups.set(materialKey, []);
    }
    materialGroups.get(materialKey)!.push(mesh);
  });

  return materialGroups;
};

export const createInstancedMesh = (
  meshes: THREE.Mesh[],
  maxCount: number = 1000
): THREE.InstancedMesh | null => {
  if (meshes.length === 0) return null;

  const referenceMesh = meshes[0];
  const geometry = referenceMesh.geometry.clone();
  const refMaterial = referenceMesh.material;
  const material = Array.isArray(refMaterial)
    ? refMaterial.map((m) => m.clone())
    : refMaterial.clone();

  const instancedMesh = new THREE.InstancedMesh(
    geometry,
    material as THREE.Material,
    Math.min(meshes.length, maxCount)
  );

  const matrix = new THREE.Matrix4();

  meshes.forEach((mesh, index) => {
    if (index >= maxCount) return;
    mesh.updateMatrixWorld();
    matrix.copy(mesh.matrixWorld);
    instancedMesh.setMatrixAt(index, matrix);
  });

  instancedMesh.instanceMatrix.needsUpdate = true;
  instancedMesh.computeBoundingBox();
  instancedMesh.computeBoundingSphere();

  return instancedMesh;
};

export const disposeObject3D = (object: THREE.Object3D): void => {
  object.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      if (child.geometry) {
        child.geometry.dispose();
      }

      if (child.material) {
        if (Array.isArray(child.material)) {
          child.material.forEach((mat) => mat.dispose());
        } else {
          child.material.dispose();
        }
      }
    }

    if (child instanceof THREE.InstancedMesh) {
      child.dispose();
    }
  });

  optimizedPartsCache.delete(object.uuid);
};

export const clearAllCachedResources = (): void => {
  optimizedPartsCache.forEach((optimized) => {
    if (optimized.mesh) {
      disposeObject3D(optimized.mesh);
    }
  });
  optimizedPartsCache.clear();
};

export const getMemoryUsage = (): {
  geometries: number;
  textures: number;
  materials: number;
} => {
  let geometries = 0;
  let textures = 0;
  let materials = 0;

  return { geometries, textures, materials };
};

export const createOptimizedPart = (part: Part): OptimizedPart => {
  const cached = optimizedPartsCache.get(part.id);
  if (cached) return cached;

  const boundingBox = new THREE.Box3();
  const boundingSphere = new THREE.Sphere();

  if (part.mesh) {
    boundingBox.setFromObject(part.mesh);
    boundingBox.getBoundingSphere(boundingSphere);
  }

  const optimized: OptimizedPart = {
    id: part.id,
    mesh: part.mesh || new THREE.Group(),
    bvh:
      part.mesh instanceof THREE.Mesh ? createBVH(part.mesh as THREE.Mesh) : null,
    boundingBox,
    boundingSphere,
    isVisible: true,
    lod: null,
  };

  optimizedPartsCache.set(part.id, optimized);
  return optimized;
};

export const updateVisibility = (
  parts: Part[],
  camera: THREE.Camera,
  useFrustumCulling: boolean = true
): void => {
  const visibleParts = useFrustumCulling
    ? frustumCulling(parts, camera)
    : new Set(parts.map((p) => p.id));

  parts.forEach((part) => {
    if (part.mesh) {
      const shouldBeVisible = visibleParts.has(part.id);
      if (part.mesh.visible !== shouldBeVisible) {
        part.mesh.visible = shouldBeVisible;
      }
    }
  });
};
