"use client";

import { useState, useEffect, useCallback } from "react";
import { WidgetConfig } from "@/lib/widgets/types";

export function useWidgets(projectId?: string) {
  const [widgets, setWidgets] = useState<WidgetConfig[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const mapToWidgetConfig = useCallback(
    (widget: any): WidgetConfig => ({
      id: widget.id,
      name: widget.name,
      type: widget.type,
      data: widget.data,
      x: widget.x ?? undefined,
      y: widget.y ?? undefined,
      w: widget.w ?? undefined,
      h: widget.h ?? undefined,
    }),
    []
  );

  const fetchWidgets = useCallback(async () => {
    if (!projectId) {
      setWidgets([]);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch(`/api/projects/${projectId}/widgets`);

      if (!response.ok) {
        throw new Error("Failed to fetch widgets");
      }

      const data = await response.json();
      setWidgets(Array.isArray(data) ? data.map(mapToWidgetConfig) : []);
    } catch (err) {
      console.error("Failed to fetch widgets:", err);
      setError(err instanceof Error ? err.message : "Failed to fetch widgets");
    } finally {
      setIsLoading(false);
    }
  }, [projectId, mapToWidgetConfig]);

  const updateWidgetLayout = useCallback(
    async (updatedWidgets: WidgetConfig[]) => {
      if (!projectId || !updatedWidgets.length) return;

      try {
        const response = await fetch(
          `/api/projects/${projectId}/widgets/positions`,
          {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              updates: updatedWidgets.map((widget) => ({
                id: widget.id,
                x: widget.x ?? 0,
                y: widget.y ?? 0,
                w: widget.w ?? 4,
                h: widget.h ?? 6,
              })),
            }),
          }
        );

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error || "Failed to update widget layout");
        }

        // Optimistically update local state to reflect new layout
        setWidgets((prev) => {
          if (!prev) return prev;
          const widgetMap = new Map(prev.map((widget) => [widget.id, widget]));
          updatedWidgets.forEach((widget) => {
            const existing = widgetMap.get(widget.id);
            if (existing) {
              widgetMap.set(widget.id, {
                ...existing,
                x: widget.x ?? existing.x,
                y: widget.y ?? existing.y,
                w: widget.w ?? existing.w,
                h: widget.h ?? existing.h,
              });
            }
          });
          return Array.from(widgetMap.values());
        });
      } catch (error) {
        console.error("Failed to update widget layout:", error);
        throw error;
      }
    },
    [projectId, fetchWidgets]
  );

  const deleteWidget = useCallback(
    async (widgetId: string) => {
      if (!projectId) return;

      try {
        const response = await fetch(
          `/api/projects/${projectId}/widgets/${widgetId}`,
          {
            method: "DELETE",
          }
        );

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error || "Failed to delete widget");
        }

        // Remove widget from local state
        setWidgets((prev) =>
          prev ? prev.filter((w) => w.id !== widgetId) : null
        );
      } catch (error) {
        console.error("Failed to delete widget:", error);
        throw error;
      }
    },
    [projectId]
  );

  const refreshWidgets = useCallback(() => {
    return fetchWidgets();
  }, [fetchWidgets]);

  useEffect(() => {
    fetchWidgets();
  }, [fetchWidgets]);

  return {
    widgets,
    isLoading,
    error,
    updateWidgetLayout,
    deleteWidget,
    refreshWidgets,
    setWidgets,
  };
}
