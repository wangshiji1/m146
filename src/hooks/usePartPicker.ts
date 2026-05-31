import { useCallback } from 'react';
import { useSimulationStore } from '@/store/useSimulationStore';
import type { Part } from '@/types/simulation';

export const usePartPicker = () => {
  const {
    parts,
    selectedPartId,
    hoveredPartId,
    setSelectedPartId,
    setFocusPartId,
    updatePart,
    addToast,
  } = useSimulationStore();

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

  const clearSelection = useCallback(() => {
    setSelectedPartId(null);
  }, [setSelectedPartId]);

  const focusOnPart = useCallback(
    (partId: string) => {
      setFocusPartId(partId);
    },
    [setFocusPartId]
  );

  return {
    parts,
    selectedPartId,
    hoveredPartId,
    setSelectedPartId,
    selectPart,
    clearSelection,
    focusOnPart,
  };
};
