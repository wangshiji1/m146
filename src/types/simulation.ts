import * as THREE from 'three';

export type PartStatus = 'assembled' | 'disassembling' | 'disassembled' | 'assembling';

export type ConstraintType = 'translate' | 'rotate' | 'screw' | 'detach';

export type Axis = 'x' | 'y' | 'z';

export type CameraMode = 'orbit' | 'firstPerson' | 'follow';

export type AssemblyMode = 'disassemble' | 'assemble';

export interface Constraint {
  id: string;
  partId: string;
  type: ConstraintType;
  axis: Axis;
  minLimit: number;
  maxLimit: number;
  targetPosition?: THREE.Vector3;
  targetRotation?: THREE.Euler;
  collisionParts: string[];
}

export interface Part {
  id: string;
  name: string;
  parentId: string | null;
  children: string[];
  mesh: THREE.Object3D | null;
  originalPosition: THREE.Vector3;
  originalRotation: THREE.Euler;
  currentPosition: THREE.Vector3;
  currentRotation: THREE.Euler;
  disassembledPosition: THREE.Vector3;
  disassembledRotation: THREE.Euler;
  status: PartStatus;
  constraints: Constraint[];
  material: THREE.Material | THREE.Material[] | null;
  isSelected: boolean;
  isHighlighted: boolean;
}

export interface AnimationStep {
  id: string;
  partId: string;
  action: 'disassemble' | 'assemble';
  duration: number;
  delay: number;
  constraints: string[];
  description: string;
}

export interface AnimationSequence {
  id: string;
  name: string;
  steps: AnimationStep[];
  totalDuration: number;
  currentStepIndex: number;
  isPlaying: boolean;
  speed: number;
  currentTime: number;
}

export interface ViewState {
  cameraMode: CameraMode;
  followPartId: string | null;
  cameraPosition: THREE.Vector3;
  cameraTarget: THREE.Vector3;
  cameraRotation?: THREE.Euler;
  isLocked: boolean;
  fieldOfView: number;
  zoomDelta: number;
  panDelta: { x: number; y: number };
  shouldReset: boolean;
  orbitTarget?: THREE.Vector3;
}

export interface PartInfo {
  partId: string;
  specifications: Record<string, string>;
  usage: string;
  category: string;
  manufacturer: string;
  modelNumber: string;
  weight: string;
  dimensions: string;
  material: string;
  notes: string;
}

export interface CustomWorkflowStep {
  partId: string;
  partName: string;
  action: 'disassemble' | 'assemble';
  timestamp: number;
}

export interface CustomWorkflow {
  id: string;
  name: string;
  modelId: string;
  steps: CustomWorkflowStep[];
  createdAt: number;
  updatedAt: number;
}

export interface ToastMessage {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  message: string;
  duration: number;
}

export interface SimulationState {
  parts: Part[];
  selectedPartId: string | null;
  hoveredPartId: string | null;
  focusPartId: string | null;
  assemblyMode: AssemblyMode;
  isLoading: boolean;
  loadingProgress: number;
  modelLoaded: boolean;
  animationSequence: AnimationSequence | null;
  viewState: ViewState;
  toasts: ToastMessage[];
  showCollision: boolean;
  showConstraints: boolean;
  explodedView: boolean;
  setParts: (parts: Part[]) => void;
  setSelectedPartId: (id: string | null) => void;
  setHoveredPartId: (id: string | null) => void;
  setFocusPartId: (id: string | null) => void;
  setAssemblyMode: (mode: AssemblyMode) => void;
  setIsLoading: (loading: boolean) => void;
  setLoadingProgress: (progress: number) => void;
  setModelLoaded: (loaded: boolean) => void;
  setAnimationSequence: (seq: AnimationSequence | null) => void;
  updateViewState: (state: Partial<ViewState>) => void;
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  removeToast: (id: string) => void;
  updatePart: (id: string, updates: Partial<Part>) => void;
  setShowCollision: (show: boolean) => void;
  setShowConstraints: (show: boolean) => void;
  setExplodedView: (exploded: boolean) => void;
  customWorkflows: CustomWorkflow[];
  currentWorkflowId: string | null;
  isRecording: boolean;
  recordedSteps: CustomWorkflowStep[];
  setCustomWorkflows: (workflows: CustomWorkflow[]) => void;
  addCustomWorkflow: (workflow: CustomWorkflow) => void;
  removeCustomWorkflow: (id: string) => void;
  setCurrentWorkflowId: (id: string | null) => void;
  setIsRecording: (recording: boolean) => void;
  addRecordedStep: (step: CustomWorkflowStep) => void;
  clearRecordedSteps: () => void;
  resetParts: () => void;
  getPartById: (id: string) => Part | undefined;
}
