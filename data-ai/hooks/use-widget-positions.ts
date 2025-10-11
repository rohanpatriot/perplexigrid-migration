"use client";

import { useState, useCallback, useRef, useEffect } from 'react';
import { WidgetConfig } from '@/lib/widgets/types';
import { UpdateWidgetPositionData } from '@/lib/repositories/widget';

interface UseWidgetPositionsOptions {
  projectId: string;
  initialWidgets: WidgetConfig[];
  onPositionsUpdate?: (widgets: WidgetConfig[]) => void;
  debounceMs?: number;
  autoSave?: boolean;
}

interface UseWidgetPositionsReturn {
  widgets: WidgetConfig[];
  updatePositions: (updatedWidgets: WidgetConfig[]) => void;
  savePositions: () => Promise<void>;
  isSaving: boolean;
  hasUnsavedChanges: boolean;
}

/**
 * Custom hook for managing widget positions with automatic persistence
 */
export function useWidgetPositions({
  projectId,
  initialWidgets,
  onPositionsUpdate,
  debounceMs = 1000,
  autoSave = true,
}: UseWidgetPositionsOptions): UseWidgetPositionsReturn {
  const [widgets, setWidgets] = useState<WidgetConfig[]>(initialWidgets);
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  
  const saveTimeoutRef = useRef<NodeJS.Timeout>();
  const lastSavedPositionsRef = useRef<string>(JSON.stringify(initialWidgets));

  // Update widgets and trigger save if auto-save is enabled
  const updatePositions = useCallback((updatedWidgets: WidgetConfig[]) => {
    setWidgets(updatedWidgets);
    setHasUnsavedChanges(true);
    
    // Call external update handler
    if (onPositionsUpdate) {
      onPositionsUpdate(updatedWidgets);
    }

    // Auto-save with debouncing
    if (autoSave) {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
      
      saveTimeoutRef.current = setTimeout(() => {
        savePositions();
      }, debounceMs);
    }
  }, [onPositionsUpdate, autoSave, debounceMs]);

  // Save positions to the server
  const savePositions = useCallback(async () => {
    const currentPositions = JSON.stringify(widgets);
    
    // Skip if no changes since last save
    if (currentPositions === lastSavedPositionsRef.current) {
      setHasUnsavedChanges(false);
      return;
    }

    setIsSaving(true);
    
    try {
      // Prepare position updates
      const positionUpdates: UpdateWidgetPositionData[] = widgets.map(widget => ({
        id: widget.id,
        x: widget.x ?? 0,
        y: widget.y ?? 0,
        w: widget.w ?? 4,
        h: widget.h ?? 6,
      }));

      // Send batch update to API
      const response = await fetch(`/api/projects/${projectId}/widgets/positions`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ updates: positionUpdates }),
      });

      if (!response.ok) {
        throw new Error(`Failed to save positions: ${response.statusText}`);
      }

      // Update last saved state
      lastSavedPositionsRef.current = currentPositions;
      setHasUnsavedChanges(false);
      
      console.log('Widget positions saved successfully');
    } catch (error) {
      console.error('Failed to save widget positions:', error);
      
      // Show user-friendly error notification
      // TODO: Integrate with toast/notification system
      if (typeof window !== 'undefined') {
        // For now, just log to console
        console.warn('Auto-save failed. Changes will be saved when you refresh.');
      }
    } finally {
      setIsSaving(false);
    }
  }, [widgets, projectId]);

  // Manual save trigger (for explicit save actions)
  const forceSave = useCallback(async () => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    await savePositions();
  }, [savePositions]);

  // Update widgets when initial widgets change
  useEffect(() => {
    setWidgets(initialWidgets);
    lastSavedPositionsRef.current = JSON.stringify(initialWidgets);
    setHasUnsavedChanges(false);
  }, [initialWidgets]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  // Save on page unload if there are unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        event.preventDefault();
        event.returnValue = 'You have unsaved changes. Are you sure you want to leave?';
        
        // Attempt to save synchronously (limited browser support)
        if (navigator.sendBeacon) {
          const positionUpdates: UpdateWidgetPositionData[] = widgets.map(widget => ({
            id: widget.id,
            x: widget.x ?? 0,
            y: widget.y ?? 0,
            w: widget.w ?? 4,
            h: widget.h ?? 6,
          }));

          navigator.sendBeacon(
            `/api/projects/${projectId}/widgets/positions`,
            JSON.stringify({ updates: positionUpdates })
          );
        }
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges, widgets, projectId]);

  return {
    widgets,
    updatePositions,
    savePositions: forceSave,
    isSaving,
    hasUnsavedChanges,
  };
}

export type { UseWidgetPositionsOptions, UseWidgetPositionsReturn };
