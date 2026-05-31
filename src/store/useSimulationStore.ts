import { create } from 'zustand';
import * as THREE from 'three';
import type { SimulationState, Part, ToastMessage, ViewState, CustomWorkflow, CustomWorkflowStep } from '@/types/simulation';

const generateId = () => Math.random().toString(36).substr(2, 9);

const initialViewState: ViewState = {
  cameraMode: 'orbit',
  followPartId: null,
  cameraPosition: new THREE.Vector3(8, 8, 8),
  cameraTarget: new THREE.Vector3(0, 0, 0),
  cameraRotation: new THREE.Euler(0, 0, 0),
  isLocked: false,
  fieldOfView: 50,
  zoomDelta: 0,
  panDelta: { x: 0, y: 0 },
  shouldReset: false,
  orbitTarget: new THREE.Vector3(0, 0, 0),
};

export const useSimulationStore = create<SimulationState>((set, get) => ({
  parts: [],
  selectedPartId: null,
  hoveredPartId: null,
  focusPartId: null,
  assemblyMode: 'disassemble',
  isLoading: false,
  loadingProgress: 0,
  modelLoaded: false,
  animationSequence: null,
  viewState: initialViewState,
  toasts: [],
  showCollision: false,
  showConstraints: false,
  explodedView: false,
  customWorkflows: [],
  currentWorkflowId: null,
  isRecording: false,
  recordedSteps: [],

  setParts: (parts: Part[]) => set({ parts }),

  setSelectedPartId: (id: string | null) => {
    const { parts } = get();
    const updatedParts = parts.map((p) => ({
      ...p,
      isSelected: p.id === id,
    }));
    set({ selectedPartId: id, parts: updatedParts });
  },

  setHoveredPartId: (id: string | null) => set({ hoveredPartId: id }),

  setFocusPartId: (id: string | null) => set({ focusPartId: id }),

  setAssemblyMode: (mode) => set({ assemblyMode: mode }),

  setIsLoading: (loading) => set({ isLoading: loading }),

  setLoadingProgress: (progress) => set({ loadingProgress: progress }),

  setModelLoaded: (loaded) => set({ modelLoaded: loaded }),

  setAnimationSequence: (seq) => set({ animationSequence: seq }),

  updateViewState: (state) =>
    set((prev) => ({
      viewState: { ...prev.viewState, ...state },
    })),

  addToast: (toast: Omit<ToastMessage, 'id'>) => {
    const id = generateId();
    set((prev) => ({
      toasts: [...prev.toasts, { ...toast, id }],
    }));
    if (toast.duration > 0) {
      setTimeout(() => {
        get().removeToast(id);
      }, toast.duration);
    }
  },

  removeToast: (id: string) =>
    set((prev) => ({
      toasts: prev.toasts.filter((t) => t.id !== id),
    })),

  updatePart: (id: string, updates: Partial<Part>) =>
    set((prev) => ({
      parts: prev.parts.map((p) => (p.id === id ? { ...p, ...updates } : p)),
    })),

  setShowCollision: (show) => set({ showCollision: show }),

  setShowConstraints: (show) => set({ showConstraints: show }),

  setExplodedView: (exploded) => set({ explodedView: exploded }),

  setCustomWorkflows: (workflows: CustomWorkflow[]) => set({ customWorkflows: workflows }),

  addCustomWorkflow: (workflow: CustomWorkflow) =>
    set((prev) => ({
      customWorkflows: [...prev.customWorkflows, workflow],
    })),

  removeCustomWorkflow: (id: string) =>
    set((prev) => ({
      customWorkflows: prev.customWorkflows.filter((w) => w.id !== id),
      currentWorkflowId: prev.currentWorkflowId === id ? null : prev.currentWorkflowId,
    })),

  setCurrentWorkflowId: (id: string | null) => set({ currentWorkflowId: id }),

  setIsRecording: (recording: boolean) => set({ isRecording: recording }),

  addRecordedStep: (step: CustomWorkflowStep) =>
    set((prev) => ({
      recordedSteps: [...prev.recordedSteps, step],
    })),

  clearRecordedSteps: () => set({ recordedSteps: [] }),

  resetParts: () => {
    const { parts } = get();
    const resetParts = parts.map((p) => ({
      ...p,
      currentPosition: p.originalPosition.clone(),
      currentRotation: p.originalRotation.clone(),
      status: 'assembled' as const,
      isSelected: false,
      isHighlighted: false,
    }));
    set({ parts: resetParts, selectedPartId: null });
  },

  getPartById: (id: string) => {
    const { parts } = get();
    return parts.find((p) => p.id === id);
  },
}));
