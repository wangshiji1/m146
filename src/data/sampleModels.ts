import * as THREE from 'three';
import type { Part } from '@/types/simulation';

const generateId = () => Math.random().toString(36).substr(2, 9);

const createMaterial = (
  color: number,
  metalness: number = 0.7,
  roughness: number = 0.3
): THREE.MeshStandardMaterial => {
  return new THREE.MeshStandardMaterial({
    color,
    metalness,
    roughness,
  });
};

export const createMotorModel = (): { group: THREE.Group; parts: Part[] } => {
  const group = new THREE.Group();
  group.name = 'Industrial Motor';
  const parts: Part[] = [];

  const motorBaseId = generateId();
  const baseGeometry = new THREE.BoxGeometry(3, 0.5, 2);
  const baseMaterial = createMaterial(0x4a5568, 0.8, 0.2);
  const baseMesh = new THREE.Mesh(baseGeometry, baseMaterial);
  baseMesh.position.set(0, -1.25, 0);
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  group.add(baseMesh);

  const basePart: Part = {
    id: motorBaseId,
    name: '电机底座',
    parentId: null,
    children: [],
    mesh: baseMesh,
    originalPosition: baseMesh.position.clone(),
    originalRotation: baseMesh.rotation.clone(),
    currentPosition: baseMesh.position.clone(),
    currentRotation: baseMesh.rotation.clone(),
    disassembledPosition: new THREE.Vector3(-4, -1.25, 0),
    disassembledRotation: new THREE.Euler(0, 0, 0),
    status: 'assembled',
    constraints: [],
    material: baseMaterial,
    isSelected: false,
    isHighlighted: false,
  };
  parts.push(basePart);

  const motorBodyId = generateId();
  const bodyGeometry = new THREE.CylinderGeometry(1, 1, 2.5, 32);
  const bodyMaterial = createMaterial(0x718096, 0.6, 0.4);
  const bodyMesh = new THREE.Mesh(bodyGeometry, bodyMaterial);
  bodyMesh.rotation.z = Math.PI / 2;
  bodyMesh.position.set(0, 0, 0);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  const bodyPart: Part = {
    id: motorBodyId,
    name: '电机壳体',
    parentId: motorBaseId,
    children: [],
    mesh: bodyMesh,
    originalPosition: bodyMesh.position.clone(),
    originalRotation: bodyMesh.rotation.clone(),
    currentPosition: bodyMesh.position.clone(),
    currentRotation: bodyMesh.rotation.clone(),
    disassembledPosition: new THREE.Vector3(0, 4, 0),
    disassembledRotation: new THREE.Euler(0, 0, 0),
    status: 'assembled',
    constraints: [],
    material: bodyMaterial,
    isSelected: false,
    isHighlighted: false,
  };
  parts.push(bodyPart);
  basePart.children.push(motorBodyId);

  const frontCoverId = generateId();
  const frontCoverGeometry = new THREE.CylinderGeometry(1.1, 0.9, 0.4, 32);
  const frontCoverMaterial = createMaterial(0x2d3748, 0.9, 0.1);
  const frontCoverMesh = new THREE.Mesh(frontCoverGeometry, frontCoverMaterial);
  frontCoverMesh.rotation.z = Math.PI / 2;
  frontCoverMesh.position.set(1.45, 0, 0);
  frontCoverMesh.castShadow = true;
  frontCoverMesh.receiveShadow = true;
  group.add(frontCoverMesh);

  const frontCoverPart: Part = {
    id: frontCoverId,
    name: '前端盖',
    parentId: motorBodyId,
    children: [],
    mesh: frontCoverMesh,
    originalPosition: frontCoverMesh.position.clone(),
    originalRotation: frontCoverMesh.rotation.clone(),
    currentPosition: frontCoverMesh.position.clone(),
    currentRotation: frontCoverMesh.rotation.clone(),
    disassembledPosition: new THREE.Vector3(4, 0, 0),
    disassembledRotation: new THREE.Euler(0, 0, 0),
    status: 'assembled',
    constraints: [],
    material: frontCoverMaterial,
    isSelected: false,
    isHighlighted: false,
  };
  parts.push(frontCoverPart);
  bodyPart.children.push(frontCoverId);

  const rearCoverId = generateId();
  const rearCoverGeometry = new THREE.CylinderGeometry(1.1, 0.9, 0.4, 32);
  const rearCoverMaterial = createMaterial(0x2d3748, 0.9, 0.1);
  const rearCoverMesh = new THREE.Mesh(rearCoverGeometry, rearCoverMaterial);
  rearCoverMesh.rotation.z = Math.PI / 2;
  rearCoverMesh.position.set(-1.45, 0, 0);
  rearCoverMesh.castShadow = true;
  rearCoverMesh.receiveShadow = true;
  group.add(rearCoverMesh);

  const rearCoverPart: Part = {
    id: rearCoverId,
    name: '后端盖',
    parentId: motorBodyId,
    children: [],
    mesh: rearCoverMesh,
    originalPosition: rearCoverMesh.position.clone(),
    originalRotation: rearCoverMesh.rotation.clone(),
    currentPosition: rearCoverMesh.position.clone(),
    currentRotation: rearCoverMesh.rotation.clone(),
    disassembledPosition: new THREE.Vector3(-4, 0, 0),
    disassembledRotation: new THREE.Euler(0, 0, 0),
    status: 'assembled',
    constraints: [],
    material: rearCoverMaterial,
    isSelected: false,
    isHighlighted: false,
  };
  parts.push(rearCoverPart);
  bodyPart.children.push(rearCoverId);

  const rotorId = generateId();
  const rotorGeometry = new THREE.CylinderGeometry(0.6, 0.6, 2, 32);
  const rotorMaterial = createMaterial(0xecc94b, 0.3, 0.7);
  const rotorMesh = new THREE.Mesh(rotorGeometry, rotorMaterial);
  rotorMesh.rotation.z = Math.PI / 2;
  rotorMesh.position.set(0, 0, 0);
  rotorMesh.castShadow = true;
  rotorMesh.receiveShadow = true;
  group.add(rotorMesh);

  const rotorPart: Part = {
    id: rotorId,
    name: '转子组件',
    parentId: motorBodyId,
    children: [],
    mesh: rotorMesh,
    originalPosition: rotorMesh.position.clone(),
    originalRotation: rotorMesh.rotation.clone(),
    currentPosition: rotorMesh.position.clone(),
    currentRotation: rotorMesh.rotation.clone(),
    disassembledPosition: new THREE.Vector3(0, 0, 4),
    disassembledRotation: new THREE.Euler(0, 0, 0),
    status: 'assembled',
    constraints: [],
    material: rotorMaterial,
    isSelected: false,
    isHighlighted: false,
  };
  parts.push(rotorPart);
  bodyPart.children.push(rotorId);

  const shaftId = generateId();
  const shaftGeometry = new THREE.CylinderGeometry(0.2, 0.2, 3.5, 16);
  const shaftMaterial = createMaterial(0xe2e8f0, 0.95, 0.05);
  const shaftMesh = new THREE.Mesh(shaftGeometry, shaftMaterial);
  shaftMesh.rotation.z = Math.PI / 2;
  shaftMesh.position.set(0, 0, 0);
  shaftMesh.castShadow = true;
  shaftMesh.receiveShadow = true;
  group.add(shaftMesh);

  const shaftPart: Part = {
    id: shaftId,
    name: '输出轴',
    parentId: rotorId,
    children: [],
    mesh: shaftMesh,
    originalPosition: shaftMesh.position.clone(),
    originalRotation: shaftMesh.rotation.clone(),
    currentPosition: shaftMesh.position.clone(),
    currentRotation: shaftMesh.rotation.clone(),
    disassembledPosition: new THREE.Vector3(5, 0, 0),
    disassembledRotation: new THREE.Euler(0, 0, 0),
    status: 'assembled',
    constraints: [],
    material: shaftMaterial,
    isSelected: false,
    isHighlighted: false,
  };
  parts.push(shaftPart);
  rotorPart.children.push(shaftId);

  const coolingFanId = generateId();
  const fanBlades = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const bladeGeometry = new THREE.BoxGeometry(0.1, 0.6, 0.05);
    const bladeMaterial = createMaterial(0x1a202c, 0.5, 0.5);
    const blade = new THREE.Mesh(bladeGeometry, bladeMaterial);
    blade.position.set(0, 0.3, 0);
    blade.rotation.y = (i * Math.PI) / 4;
    fanBlades.add(blade);
  }
  const fanHubGeometry = new THREE.CylinderGeometry(0.15, 0.15, 0.3, 16);
  const fanHubMaterial = createMaterial(0x1a202c, 0.8, 0.2);
  const fanHub = new THREE.Mesh(fanHubGeometry, fanHubMaterial);
  fanHub.rotation.z = Math.PI / 2;
  fanBlades.add(fanHub);
  fanBlades.rotation.z = Math.PI / 2;
  fanBlades.position.set(-1.8, 0, 0);
  group.add(fanBlades);

  const coolingFanPart: Part = {
    id: coolingFanId,
    name: '散热风扇',
    parentId: rearCoverId,
    children: [],
    mesh: fanBlades,
    originalPosition: fanBlades.position.clone(),
    originalRotation: fanBlades.rotation.clone(),
    currentPosition: fanBlades.position.clone(),
    currentRotation: fanBlades.rotation.clone(),
    disassembledPosition: new THREE.Vector3(-5, 0, 0),
    disassembledRotation: new THREE.Euler(0, 0, 0),
    status: 'assembled',
    constraints: [],
    material: null,
    isSelected: false,
    isHighlighted: false,
  };
  parts.push(coolingFanPart);
  rearCoverPart.children.push(coolingFanId);

  const terminalBoxId = generateId();
  const terminalBoxGeometry = new THREE.BoxGeometry(0.8, 0.6, 0.6);
  const terminalBoxMaterial = createMaterial(0x742a2a, 0.5, 0.5);
  const terminalBoxMesh = new THREE.Mesh(terminalBoxGeometry, terminalBoxMaterial);
  terminalBoxMesh.position.set(0, 1.3, 0);
  terminalBoxMesh.castShadow = true;
  terminalBoxMesh.receiveShadow = true;
  group.add(terminalBoxMesh);

  const terminalBoxPart: Part = {
    id: terminalBoxId,
    name: '接线盒',
    parentId: motorBodyId,
    children: [],
    mesh: terminalBoxMesh,
    originalPosition: terminalBoxMesh.position.clone(),
    originalRotation: terminalBoxMesh.rotation.clone(),
    currentPosition: terminalBoxMesh.position.clone(),
    currentRotation: terminalBoxMesh.rotation.clone(),
    disassembledPosition: new THREE.Vector3(0, 5, 0),
    disassembledRotation: new THREE.Euler(0, 0, 0),
    status: 'assembled',
    constraints: [],
    material: terminalBoxMaterial,
    isSelected: false,
    isHighlighted: false,
  };
  parts.push(terminalBoxPart);
  bodyPart.children.push(terminalBoxId);

  for (let i = 0; i < 4; i++) {
    const boltId = generateId();
    const boltGeometry = new THREE.CylinderGeometry(0.08, 0.08, 0.6, 8);
    const boltMaterial = createMaterial(0x4a5568, 0.9, 0.1);
    const boltMesh = new THREE.Mesh(boltGeometry, boltMaterial);
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    boltMesh.position.set(
      1.65,
      Math.cos(angle) * 0.7,
      Math.sin(angle) * 0.7
    );
    boltMesh.rotation.z = Math.PI / 2;
    boltMesh.castShadow = true;
    boltMesh.receiveShadow = true;
    group.add(boltMesh);

    const boltPart: Part = {
      id: boltId,
      name: `固定螺栓_${i + 1}`,
      parentId: frontCoverId,
      children: [],
      mesh: boltMesh,
      originalPosition: boltMesh.position.clone(),
      originalRotation: boltMesh.rotation.clone(),
      currentPosition: boltMesh.position.clone(),
      currentRotation: boltMesh.rotation.clone(),
      disassembledPosition: new THREE.Vector3(
        3.5,
        Math.cos(angle) * 1.5,
        Math.sin(angle) * 1.5
      ),
      disassembledRotation: new THREE.Euler(0, 0, 0),
      status: 'assembled',
      constraints: [],
      material: boltMaterial,
      isSelected: false,
      isHighlighted: false,
    };
    parts.push(boltPart);
    frontCoverPart.children.push(boltId);
  }

  const bearingId = generateId();
  const bearingGeometry = new THREE.TorusGeometry(0.3, 0.08, 8, 32);
  const bearingMaterial = createMaterial(0xa0aec0, 0.95, 0.05);
  const bearingMesh = new THREE.Mesh(bearingGeometry, bearingMaterial);
  bearingMesh.position.set(1.3, 0, 0);
  bearingMesh.castShadow = true;
  bearingMesh.receiveShadow = true;
  group.add(bearingMesh);

  const bearingPart: Part = {
    id: bearingId,
    name: '前轴承',
    parentId: frontCoverId,
    children: [],
    mesh: bearingMesh,
    originalPosition: bearingMesh.position.clone(),
    originalRotation: bearingMesh.rotation.clone(),
    currentPosition: bearingMesh.position.clone(),
    currentRotation: bearingMesh.rotation.clone(),
    disassembledPosition: new THREE.Vector3(4, 2, 0),
    disassembledRotation: new THREE.Euler(0, 0, 0),
    status: 'assembled',
    constraints: [],
    material: bearingMaterial,
    isSelected: false,
    isHighlighted: false,
  };
  parts.push(bearingPart);
  frontCoverPart.children.push(bearingId);

  return { group, parts };
};

export const sampleModels = [
  {
    id: 'motor',
    name: '工业电机',
    description: '三相异步电动机，包含壳体、转子、轴承、端盖等组件',
    createModel: createMotorModel,
  },
];

export const getModelById = (id: string) => {
  return sampleModels.find((m) => m.id === id);
};
