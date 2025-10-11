import { ComponentType, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2 } from "lucide-react";

/**
 * Loading component for dynamic imports
 */
const DefaultLoadingComponent: ComponentType = () => (
  <div className="flex items-center justify-center p-8">
    <Loader2 className="h-6 w-6 animate-spin" />
  </div>
);

/**
 * Skeleton loading component for widgets
 */
const WidgetSkeleton: ComponentType = () => (
  <div className="space-y-4 p-4">
    <Skeleton className="h-6 w-3/4" />
    <Skeleton className="h-32 w-full" />
    <div className="flex gap-2">
      <Skeleton className="h-4 w-16" />
      <Skeleton className="h-4 w-20" />
    </div>
  </div>
);

/**
 * Chart skeleton for chart widgets
 */
const ChartSkeleton: ComponentType = () => (
  <div className="space-y-4 p-4">
    <Skeleton className="h-6 w-1/2" />
    <div className="space-y-2">
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-5/6" />
      <Skeleton className="h-4 w-4/6" />
      <Skeleton className="h-4 w-3/6" />
    </div>
    <Skeleton className="h-48 w-full" />
  </div>
);

/**
 * Enhanced dynamic import with performance optimizations
 */
export function createDynamicImport<T = Record<string, unknown>>(
  importFn: () => Promise<{ default: ComponentType<T> }>,
  options: {
    loading?: ComponentType;
    ssr?: boolean;
    suspense?: boolean;
  } = {}
) {
  return dynamic(importFn, {
    loading: options.loading || DefaultLoadingComponent,
    ssr: options.ssr ?? true,
    suspense: options.suspense ?? false,
  });
}

/**
 * Dynamic imports for widget components with optimized loading
 */
export const DynamicWidgets = {
  // Chart widgets
  LineChart: createDynamicImport(
    () => import("@/components/widgets/charts/line-chart-widget"),
    { loading: ChartSkeleton }
  ),
  BarChart: createDynamicImport(
    () => import("@/components/widgets/charts/bar-chart-widget"),
    { loading: ChartSkeleton }
  ),
  PieChart: createDynamicImport(
    () => import("@/components/widgets/charts/pie-chart-widget"),
    { loading: ChartSkeleton }
  ),
  AreaChart: createDynamicImport(
    () => import("@/components/widgets/charts/area-chart-widget"),
    { loading: ChartSkeleton }
  ),
  ScatterPlot: createDynamicImport(
    () => import("@/components/widgets/charts/scatter-plot-widget"),
    { loading: ChartSkeleton }
  ),
  Histogram: createDynamicImport(
    () => import("@/components/widgets/charts/histogram-widget"),
    { loading: ChartSkeleton }
  ),
  BoxPlot: createDynamicImport(
    () => import("@/components/widgets/charts/box-plot-widget"),
    { loading: ChartSkeleton }
  ),
  HeatMap: createDynamicImport(
    () => import("@/components/widgets/charts/heatmap-widget"),
    { loading: ChartSkeleton }
  ),
  WordCloud: createDynamicImport(
    () => import("@/components/widgets/charts/wordcloud-widget"),
    { loading: ChartSkeleton }
  ),
  BubbleChart: createDynamicImport(
    () => import("@/components/widgets/charts/bubble-chart-widget"),
    { loading: ChartSkeleton }
  ),
  Treemap: createDynamicImport(
    () => import("@/components/widgets/charts/treemap-widget"),
    { loading: ChartSkeleton }
  ),
  PlotChart: createDynamicImport(
    () => import("@/components/widgets/charts/plot-chart-widget"),
    { loading: ChartSkeleton }
  ),

  // Metric widgets
  KPI: createDynamicImport(
    () => import("@/components/widgets/metrics/kpi-widget"),
    { loading: WidgetSkeleton }
  ),
  StatsCard: createDynamicImport(
    () => import("@/components/widgets/metrics/stats-card-widget"),
    { loading: WidgetSkeleton }
  ),
  Progress: createDynamicImport(
    () => import("@/components/widgets/metrics/progress-widget"),
    { loading: WidgetSkeleton }
  ),
  Gauge: createDynamicImport(
    () => import("@/components/widgets/metrics/gauge-widget"),
    { loading: WidgetSkeleton }
  ),

  // Display widgets
  Table: createDynamicImport(
    () => import("@/components/widgets/display/table-widget"),
    { loading: WidgetSkeleton }
  ),
  Text: createDynamicImport(
    () => import("@/components/widgets/display/text-widget"),
    { loading: WidgetSkeleton }
  ),
  SmallText: createDynamicImport(
    () => import("@/components/widgets/display/small-text-widget"),
    { loading: WidgetSkeleton }
  ),
  Image: createDynamicImport(
    () => import("@/components/widgets/display/image-widget"),
    { loading: WidgetSkeleton }
  ),
  Timeline: createDynamicImport(
    () => import("@/components/widgets/display/timeline-widget"),
    { loading: WidgetSkeleton }
  ),
  Map: createDynamicImport(
    () => import("@/components/widgets/display/map-widget"),
    { loading: WidgetSkeleton }
  ),
};

/**
 * Dynamic imports for heavy UI components
 */
export const DynamicComponents = {
  // Dashboard components
  DashboardGrid: createDynamicImport(
    () => import("@/components/dashboard/dashboard-grid"),
    { loading: () => <Skeleton className="h-96 w-full" /> }
  ),

  // Export components
  ExportDialog: createDynamicImport(
    () => import("@/components/dashboard/export-dialog"),
    { ssr: false }
  ),

  // Chat components
  ChatPanel: createDynamicImport(() => import("@/components/chat/chat-panel"), {
    loading: () => <Skeleton className="h-full w-80" />,
  }),

  // Data source components
  DataSourcesPanel: createDynamicImport(
    () => import("@/components/data-sources/data-sources-panel"),
    { loading: () => <Skeleton className="h-64 w-full" /> }
  ),
};

/**
 * Preload critical components
 */
export const preloadCriticalComponents = () => {
  if (typeof window === "undefined") {
    return;
  }

  if (window.location.pathname.includes("/dashboard/")) {
    DynamicComponents.DashboardGrid.preload?.();
  }

  DynamicComponents.ChatPanel.preload?.();
  DynamicWidgets.LineChart.preload?.();
  DynamicWidgets.BarChart.preload?.();
  DynamicWidgets.KPI.preload?.();
  DynamicWidgets.Table.preload?.();
};

/**
 * Lazy load components based on intersection observer
 */
export function createIntersectionObserverLoader<T = Record<string, unknown>>(
  importFn: () => Promise<{ default: ComponentType<T> }>,
  options: {
    rootMargin?: string;
    threshold?: number;
    loading?: ComponentType;
  } = {}
) {
  const DynamicComponent = createDynamicImport(importFn, {
    loading: options.loading,
    ssr: false,
  });

  return function LazyComponent(props: T) {
    const [shouldLoad, setShouldLoad] = useState(false);
    const ref = useRef<HTMLDivElement | null>(null);
    const LoadingComponent = options.loading ?? DefaultLoadingComponent;
    const rootMargin = options.rootMargin ?? "0px";
    const threshold = options.threshold ?? 0.1;

    useEffect(() => {
      const element = ref.current;
      if (!element) return;

      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setShouldLoad(true);
            observer.disconnect();
          }
        },
        {
          rootMargin,
          threshold,
        }
      );

      observer.observe(element);

      return () => {
        observer.disconnect();
      };
    }, [rootMargin, threshold]);

    return (
      <div ref={ref}>
        {shouldLoad ? <DynamicComponent {...props} /> : <LoadingComponent />}
      </div>
    );
  };
}
