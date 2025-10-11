"use client";

import React, { useMemo, useCallback, useState, useEffect } from 'react';
import { Responsive, WidthProvider, Layout, Layouts } from 'react-grid-layout';
import { WidgetConfig, WidgetType, getWidgetSizeConstraints } from '@/lib/widgets/types';
import { WidgetFactory } from '@/components/widgets/widget-factory';
import { useWidgetPositions } from '@/hooks/use-widget-positions';
import { DashboardSkeleton } from './dashboard-skeleton';
import { FadeTransition, StaggeredTransition } from '@/components/ui/fade-transition';
import { cn } from '@/lib/utils';

const ResponsiveGridLayout = WidthProvider(Responsive);

interface DashboardGridProps {
  projectId: string;
  initialWidgets: WidgetConfig[];
  onLayoutChange?: (widgets: WidgetConfig[]) => void;
  onWidgetEdit?: (widget: WidgetConfig) => void;
  onWidgetDelete?: (widgetId: string) => void;
  onWidgetReference?: (widgetId: string) => void;
  readonly?: boolean;
  className?: string;
  autoSave?: boolean;
  debounceMs?: number;
}

// Responsive breakpoints matching original PerplexiGrid patterns
const breakpoints = { lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 };
const cols = { lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 };

export function DashboardGrid({
  projectId,
  initialWidgets,
  onLayoutChange,
  onWidgetEdit,
  onWidgetDelete,
  onWidgetReference,
  readonly = false,
  className,
  autoSave = true,
  debounceMs = 1000,
}: DashboardGridProps) {
  const [mounted, setMounted] = useState(false);

  // Use position persistence hook
  const {
    widgets,
    updatePositions,
    savePositions,
    isSaving,
    hasUnsavedChanges,
  } = useWidgetPositions({
    projectId,
    initialWidgets,
    onPositionsUpdate: onLayoutChange,
    debounceMs,
    autoSave: autoSave && !readonly,
  });

  // Ensure component is mounted before rendering to avoid hydration issues
  useEffect(() => {
    setMounted(true);
  }, []);

  // Memoize the ResponsiveGridLayout component for performance
  const ResponsiveGrid = useMemo(() => ResponsiveGridLayout, []);

  // Convert widgets to layouts for each breakpoint
  const layouts = useMemo(() => {
    const baseLayout: Layout[] = widgets.map((widget, index) => {
      const constraints = getWidgetSizeConstraints(widget.type);
      
      return {
        i: widget.id,
        x: widget.x ?? (index % cols.lg),
        y: widget.y ?? Math.floor(index / cols.lg),
        w: widget.w ?? Math.max(constraints.minW, 4),
        h: widget.h ?? Math.max(constraints.minH, 6),
        minW: constraints.minW,
        minH: constraints.minH,
        maxW: constraints.maxW,
        maxH: constraints.maxH,
        isDraggable: !readonly,
        isResizable: !readonly,
      };
    });

    // Generate responsive layouts
    const responsiveLayouts: Layouts = {};
    Object.keys(cols).forEach((breakpoint) => {
      const colCount = cols[breakpoint as keyof typeof cols];
      responsiveLayouts[breakpoint] = baseLayout.map((item) => ({
        ...item,
        // Adjust width for smaller screens
        w: Math.min(item.w, colCount),
        x: Math.min(item.x, Math.max(0, colCount - item.w)),
      }));
    });

    return responsiveLayouts;
  }, [widgets, readonly]);

  // Handle layout changes with position persistence
  const handleLayoutChange = useCallback(
    (currentLayout: Layout[], allLayouts: Layouts) => {
      if (readonly) return;

      // Update widgets with new positions
      const updatedWidgets = widgets.map((widget) => {
        const layoutItem = currentLayout.find((item) => item.i === widget.id);
        if (layoutItem) {
          return {
            ...widget,
            x: layoutItem.x,
            y: layoutItem.y,
            w: layoutItem.w,
            h: layoutItem.h,
          };
        }
        return widget;
      });

      // Update positions with automatic persistence
      updatePositions(updatedWidgets);
    },
    [widgets, updatePositions, readonly]
  );

  // Handle drag prevention for interactive elements
  const handleDragStart = useCallback(
    (layout: Layout[], oldItem: Layout, newItem: Layout, placeholder: Layout, e: MouseEvent, element: HTMLElement) => {
      // Prevent dragging if the target is an interactive element
      const target = e.target as HTMLElement;
      const interactiveSelectors = [
        'button',
        'input',
        'select',
        'textarea',
        'a',
        '[role="button"]',
        '[tabindex]',
        '.react-resizable-handle',
      ];

      const isInteractive = interactiveSelectors.some(selector => 
        target.matches(selector) || target.closest(selector)
      );

      if (isInteractive) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }

      return true;
    },
    []
  );

  // Handle widget actions
  const handleWidgetEdit = useCallback(
    (widget: WidgetConfig) => {
      if (!readonly && onWidgetEdit) {
        onWidgetEdit(widget);
      }
    },
    [onWidgetEdit, readonly]
  );

  const handleWidgetDelete = useCallback(
    (widgetId: string) => {
      if (!readonly && onWidgetDelete) {
        onWidgetDelete(widgetId);
      }
    },
    [onWidgetDelete, readonly]
  );

  const handleWidgetReference = useCallback(
    (widgetId: string) => {
      if (onWidgetReference) {
        onWidgetReference(widgetId);
      }
    },
    [onWidgetReference]
  );

  // Memoize children to prevent unnecessary re-renders
  const children = useMemo(() => {
    return widgets.map((widget) => (
      <div key={widget.id} className="widget-container">
        <WidgetFactory
          type={widget.type}
          data={widget.data}
          id={widget.id}
          onEdit={() => handleWidgetEdit(widget)}
          onDelete={() => handleWidgetDelete(widget.id)}
          onReference={() => handleWidgetReference(widget.id)}
          readonly={readonly}
        />
      </div>
    ));
  }, [widgets, handleWidgetEdit, handleWidgetDelete, handleWidgetReference, readonly]);

  // Don't render until mounted to avoid hydration issues
  if (!mounted) {
    return (
      <DashboardSkeleton
        widgetCount={initialWidgets.length}
        showHeader={false}
        showSidebar={false}
        className={className}
      />
    );
  }

  return (
    <FadeTransition show={mounted} duration={300}>
      <div className={cn("dashboard-grid", className)}>
        {/* Save status indicator */}
        <FadeTransition show={!readonly && (isSaving || hasUnsavedChanges)}>
          <div className="fixed top-4 right-4 z-50 flex items-center gap-2 bg-background border rounded-lg px-3 py-2 shadow-lg">
            {isSaving ? (
              <>
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
                <span className="text-sm text-muted-foreground">Saving...</span>
              </>
            ) : hasUnsavedChanges ? (
              <>
                <div className="w-2 h-2 bg-orange-500 rounded-full" />
                <span className="text-sm text-muted-foreground">Unsaved changes</span>
              </>
            ) : null}
          </div>
        </FadeTransition>

        <ResponsiveGrid
          className="layout"
          layouts={layouts}
          breakpoints={breakpoints}
          cols={cols}
          rowHeight={60}
          margin={[16, 16]}
          containerPadding={[0, 0]}
          onLayoutChange={handleLayoutChange}
          onDragStart={handleDragStart}
          isDraggable={!readonly}
          isResizable={!readonly}
          useCSSTransforms={true}
          preventCollision={false}
          compactType="vertical"
          // Mobile touch optimization
          transformScale={1}
          // Accessibility
          role="grid"
          aria-label="Dashboard widgets grid"
          // Drag handle selector to prevent dragging from interactive elements
          draggableHandle=".widget-drag-handle"
        >
          {children}
        </ResponsiveGrid>
      </div>
    </FadeTransition>
  );
}

// Export types for external use
export type { DashboardGridProps };