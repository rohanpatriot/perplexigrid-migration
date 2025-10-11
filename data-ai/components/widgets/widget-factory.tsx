"use client";

import React, { Suspense } from "react";
import { WidgetType, WidgetTypeMap, WidgetProps } from "@/lib/widgets/types";
import { WidgetWrapper } from "./widget-wrapper";
import { WidgetSkeleton } from "./widget-skeleton";
import { WidgetErrorBoundary } from "./widget-error-boundary";
import { DynamicWidgets } from "@/lib/performance/dynamic-imports";
import { performanceMonitor } from "@/lib/performance/metrics";

// Widget registry using optimized dynamic imports
const widgetRegistry: Record<
  WidgetType,
  React.ComponentType<WidgetProps<any>>
> = {
  LineChart: DynamicWidgets.LineChart,
  BarChart: DynamicWidgets.BarChart,
  PieChart: DynamicWidgets.PieChart,
  AreaChart: DynamicWidgets.AreaChart,
  PlotChart: DynamicWidgets.PlotChart,
  Histogram: DynamicWidgets.Histogram,
  ScatterPlot: DynamicWidgets.ScatterPlot,
  BoxPlot: DynamicWidgets.BoxPlot,
  HeatMap: DynamicWidgets.HeatMap,
  WordCloud: DynamicWidgets.WordCloud,
  BubbleChart: DynamicWidgets.BubbleChart,
  Treemap: DynamicWidgets.Treemap,
  KPI: DynamicWidgets.KPI,
  StatsCard: DynamicWidgets.StatsCard,
  Progress: DynamicWidgets.Progress,
  Gauge: DynamicWidgets.Gauge,
  Table: DynamicWidgets.Table,
  Text: DynamicWidgets.Text,
  SmallText: DynamicWidgets.SmallText,
  Image: DynamicWidgets.Image,
  Timeline: DynamicWidgets.Timeline,
  Map: DynamicWidgets.Map,
};

const supportedWidgetTypes = Object.freeze(
  Object.keys(widgetRegistry) as WidgetType[]
);

interface WidgetFactoryProps<K extends WidgetType> {
  type: K;
  data: WidgetTypeMap[K];
  id: string;
  onEdit?: () => void;
  onDelete?: () => void;
  onReference?: (id: string) => void;
  readonly?: boolean;
}

export function WidgetFactory<K extends WidgetType>({
  type,
  data,
  id,
  onEdit,
  onDelete,
  onReference,
  readonly = false,
}: WidgetFactoryProps<K>) {
  // Get the appropriate widget component
  const WidgetComponent = widgetRegistry[type];

  if (!WidgetComponent) {
    console.error(`Unknown widget type: ${type}`);
    performanceMonitor.record("widget.error.unknown_type", 1, "count", {
      type,
    });

    return (
      <WidgetWrapper
        id={id}
        title={data?.title || "Unknown Widget"}
        onEdit={onEdit}
        onDelete={onDelete}
        onReference={onReference}
        readonly={readonly}
      >
        <div className="flex items-center justify-center h-full text-muted-foreground">
          <p>Unknown widget type: {type}</p>
        </div>
      </WidgetWrapper>
    );
  }

  // Record widget render performance
  React.useEffect(() => {
    performanceMonitor.record("widget.render", 1, "count", { type, id });
  }, [type, id]);

  return (
    <WidgetErrorBoundary>
      <WidgetWrapper
        id={id}
        title={data?.title || "Untitled Widget"}
        onEdit={onEdit}
        onDelete={onDelete}
        onReference={onReference}
        readonly={readonly}
      >
        <Suspense fallback={<WidgetSkeleton />}>
          <WidgetComponent
            data={data}
            id={id}
            onEdit={onEdit}
            onDelete={onDelete}
            onReference={onReference}
            readonly={readonly}
          />
        </Suspense>
      </WidgetWrapper>
    </WidgetErrorBoundary>
  );
}

// Export the widget registry for external use
export { widgetRegistry };
export type { WidgetFactoryProps };

export function isWidgetTypeSupported(type: string): type is WidgetType {
  return supportedWidgetTypes.includes(type as WidgetType);
}

export function getSupportedWidgetTypes(): WidgetType[] {
  return supportedWidgetTypes.slice();
}
