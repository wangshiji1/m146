import type { CustomWorkflow, CustomWorkflowStep } from '@/types/simulation';

const STORAGE_KEY = 'disassembly_custom_workflows';

const generateId = () => Math.random().toString(36).substr(2, 9);

export const loadWorkflows = (): CustomWorkflow[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return [];
    return JSON.parse(data) as CustomWorkflow[];
  } catch {
    return [];
  }
};

export const saveWorkflows = (workflows: CustomWorkflow[]): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(workflows));
  } catch (e) {
    console.warn('Failed to save workflows:', e);
  }
};

export const saveWorkflow = (
  name: string,
  modelId: string,
  steps: CustomWorkflowStep[]
): CustomWorkflow => {
  const workflows = loadWorkflows();
  const now = Date.now();
  const workflow: CustomWorkflow = {
    id: generateId(),
    name,
    modelId,
    steps,
    createdAt: now,
    updatedAt: now,
  };
  workflows.push(workflow);
  saveWorkflows(workflows);
  return workflow;
};

export const deleteWorkflow = (id: string): void => {
  const workflows = loadWorkflows().filter((w) => w.id !== id);
  saveWorkflows(workflows);
};

export const renameWorkflow = (id: string, newName: string): void => {
  const workflows = loadWorkflows();
  const workflow = workflows.find((w) => w.id === id);
  if (workflow) {
    workflow.name = newName;
    workflow.updatedAt = Date.now();
    saveWorkflows(workflows);
  }
};

export const convertWorkflowToAnimationSteps = (
  workflow: CustomWorkflow
): { partId: string; action: 'disassemble' | 'assemble'; partName: string }[] => {
  return workflow.steps.map((step) => ({
    partId: step.partId,
    action: step.action,
    partName: step.partName,
  }));
};
