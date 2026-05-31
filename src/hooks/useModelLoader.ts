import { useCallback, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useSimulationStore } from '@/store/useSimulationStore';
import {
  loadGLTFModel,
  parsePartsFromModel,
  generateDefaultConstraints,
  buildPartTree,
} from '@/utils/modelUtils';
import { sampleModels } from '@/data/sampleModels';
import type { Part } from '@/types/simulation';
import { disposeObject3D } from '@/utils/performanceUtils';
import { clearCollisionCache } from '@/utils/constraintUtils';

export const useModelLoader = () => {
  const setParts = useSimulationStore((state) => state.setParts);
  const setIsLoading = useSimulationStore((state) => state.setIsLoading);
  const setLoadingProgress = useSimulationStore((state) => state.setLoadingProgress);
  const setModelLoaded = useSimulationStore((state) => state.setModelLoaded);
  const addToast = useSimulationStore((state) => state.addToast);
  const resetParts = useSimulationStore((state) => state.resetParts);
  const setSelectedPartId = useSimulationStore((state) => state.setSelectedPartId);
  const setHoveredPartId = useSimulationStore((state) => state.setHoveredPartId);

  const partsRef = useRef<Part[]>([]);
  const isLoadingRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    partsRef.current = useSimulationStore.getState().parts;
    const unsubscribe = useSimulationStore.subscribe(
      (state) => (partsRef.current = state.parts)
    );
    return unsubscribe;
  }, []);

  const cleanupResources = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    const currentParts = partsRef.current;
    currentParts.forEach((part) => {
      if (part.mesh) {
        disposeObject3D(part.mesh);
      }
    });

    clearCollisionCache();
    setSelectedPartId(null);
    setHoveredPartId(null);
    resetParts();
  }, [setSelectedPartId, setHoveredPartId, resetParts]);

  const loadSampleModel = useCallback(
    async (modelId: string = 'motor') => {
      if (isLoadingRef.current) {
        addToast({
          type: 'warning',
          message: '正在加载模型，请稍候...',
          duration: 2000,
        });
        return;
      }

      isLoadingRef.current = true;
      abortControllerRef.current = new AbortController();

      cleanupResources();
      setIsLoading(true);
      setLoadingProgress(0);

      try {
        const modelConfig = sampleModels.find((m) => m.id === modelId);
        if (!modelConfig) {
          throw new Error(`Model not found: ${modelId}`);
        }

        addToast({
          type: 'info',
          message: `正在加载模型: ${modelConfig.name}`,
          duration: 2000,
        });

        for (let i = 0; i <= 100; i += 10) {
          if (abortControllerRef.current?.signal.aborted) {
            throw new Error('加载已取消');
          }
          await new Promise((resolve) => setTimeout(resolve, 30));
          setLoadingProgress(i);
        }

        const { group, parts: modelParts } = modelConfig.createModel();

        const constraints = generateDefaultConstraints(modelParts);
        const partsWithConstraints: Part[] = modelParts.map((part) => ({
          ...part,
          constraints: constraints.filter((c) => c.partId === part.id),
        }));

        const builtParts = buildPartTree(partsWithConstraints);

        setParts(builtParts);
        setModelLoaded(true);
        setIsLoading(false);

        addToast({
          type: 'success',
          message: `模型加载成功，共 ${builtParts.length} 个零件`,
          duration: 3000,
        });

        return { group, parts: builtParts };
      } catch (error) {
        if ((error as Error).message !== '加载已取消') {
          setIsLoading(false);
          addToast({
            type: 'error',
            message: `模型加载失败: ${(error as Error).message}`,
            duration: 5000,
          });
        }
        throw error;
      } finally {
        isLoadingRef.current = false;
        abortControllerRef.current = null;
      }
    },
    [
      addToast,
      cleanupResources,
      setIsLoading,
      setLoadingProgress,
      setModelLoaded,
      setParts,
    ]
  );

  const loadGLTFModelFromFile = useCallback(
    async (file: File) => {
      if (isLoadingRef.current) {
        addToast({
          type: 'warning',
          message: '正在加载模型，请稍候...',
          duration: 2000,
        });
        return;
      }

      isLoadingRef.current = true;
      abortControllerRef.current = new AbortController();

      cleanupResources();
      setIsLoading(true);
      setLoadingProgress(0);

      try {
        const url = URL.createObjectURL(file);
        addToast({
          type: 'info',
          message: `正在加载模型: ${file.name}`,
          duration: 2000,
        });

        const model = await loadGLTFModel(url, (progress) => {
          setLoadingProgress(progress);
        });

        const parts = parsePartsFromModel(model);
        const constraints = generateDefaultConstraints(parts);
        const partsWithConstraints: Part[] = parts.map((part) => ({
          ...part,
          constraints: constraints.filter((c) => c.partId === part.id),
        }));

        const builtParts = buildPartTree(partsWithConstraints);

        setParts(builtParts);
        setModelLoaded(true);
        setIsLoading(false);

        URL.revokeObjectURL(url);

        addToast({
          type: 'success',
          message: `模型加载成功，共 ${builtParts.length} 个零件`,
          duration: 3000,
        });

        return { group: model, parts: builtParts };
      } catch (error) {
        setIsLoading(false);
        addToast({
          type: 'error',
          message: `模型加载失败: ${(error as Error).message}`,
          duration: 5000,
        });
        throw error;
      } finally {
        isLoadingRef.current = false;
        abortControllerRef.current = null;
      }
    },
    [
      addToast,
      cleanupResources,
      setIsLoading,
      setLoadingProgress,
      setModelLoaded,
      setParts,
    ]
  );

  const loadGLTFModelFromUrl = useCallback(
    async (url: string) => {
      if (isLoadingRef.current) {
        addToast({
          type: 'warning',
          message: '正在加载模型，请稍候...',
          duration: 2000,
        });
        return;
      }

      isLoadingRef.current = true;
      abortControllerRef.current = new AbortController();

      cleanupResources();
      setIsLoading(true);
      setLoadingProgress(0);

      try {
        addToast({
          type: 'info',
          message: '正在加载模型...',
          duration: 2000,
        });

        const model = await loadGLTFModel(url, (progress) => {
          setLoadingProgress(progress);
        });

        const parts = parsePartsFromModel(model);
        const constraints = generateDefaultConstraints(parts);
        const partsWithConstraints: Part[] = parts.map((part) => ({
          ...part,
          constraints: constraints.filter((c) => c.partId === part.id),
        }));

        const builtParts = buildPartTree(partsWithConstraints);

        setParts(builtParts);
        setModelLoaded(true);
        setIsLoading(false);

        addToast({
          type: 'success',
          message: `模型加载成功，共 ${builtParts.length} 个零件`,
          duration: 3000,
        });

        return { group: model, parts: builtParts };
      } catch (error) {
        setIsLoading(false);
        addToast({
          type: 'error',
          message: `模型加载失败: ${(error as Error).message}`,
          duration: 5000,
        });
        throw error;
      } finally {
        isLoadingRef.current = false;
        abortControllerRef.current = null;
      }
    },
    [
      addToast,
      cleanupResources,
      setIsLoading,
      setLoadingProgress,
      setModelLoaded,
      setParts,
    ]
  );

  const unloadModel = useCallback(() => {
    cleanupResources();
    setModelLoaded(false);
    addToast({
      type: 'info',
      message: '模型已卸载',
      duration: 2000,
    });
  }, [addToast, cleanupResources, setModelLoaded]);

  useEffect(() => {
    return () => {
      cleanupResources();
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [cleanupResources]);

  return {
    loadSampleModel,
    loadGLTFModelFromFile,
    loadGLTFModelFromUrl,
    unloadModel,
  };
};
