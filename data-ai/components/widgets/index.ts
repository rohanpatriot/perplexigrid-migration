// Widget Factory and Core Components
export { WidgetFactory, widgetRegistry, isWidgetTypeSupported, getSupportedWidgetTypes } from './widget-factory';
export { WidgetWrapper } from './widget-wrapper';
export { WidgetErrorBoundary, WidgetErrorFallback, CompactWidgetErrorFallback } from './widget-error-boundary';

// Theme Components
export { WidgetThemeProvider, useWidgetTheme, getWidgetStyles } from './widget-theme-provider';
export { WidgetThemeToggle, WidgetThemeCustomizer } from './widget-theme-toggle';

// Widget Types and Utilities
export * from '@/lib/widgets/types';

// Chart Widgets
export { default as LineChartWidget } from './charts/line-chart-widget';
export { default as BarChartWidget } from './charts/bar-chart-widget';
export { default as PieChartWidget } from './charts/pie-chart-widget';
export { default as AreaChartWidget } from './charts/area-chart-widget';
export { default as PlotChartWidget } from './charts/plot-chart-widget';
export { default as HistogramWidget } from './charts/histogram-widget';
export { default as ScatterPlotWidget } from './charts/scatter-plot-widget';
export { default as BoxPlotWidget } from './charts/box-plot-widget';
export { default as HeatMapWidget } from './charts/heatmap-widget';
export { default as WordCloudWidget } from './charts/wordcloud-widget';
export { default as BubbleChartWidget } from './charts/bubble-chart-widget';
export { default as TreemapWidget } from './charts/treemap-widget';

// Metric Widgets
export { default as KPIWidget } from './metrics/kpi-widget';
export { default as StatsCardWidget } from './metrics/stats-card-widget';
export { default as ProgressWidget } from './metrics/progress-widget';
export { default as GaugeWidget } from './metrics/gauge-widget';

// Display Widgets
export { default as TableWidget } from './display/table-widget';
export { default as TextWidget } from './display/text-widget';
export { default as SmallTextWidget } from './display/small-text-widget';
export { default as ImageWidget } from './display/image-widget';
export { default as TimelineWidget } from './display/timeline-widget';
export { default as MapWidget } from './display/map-widget';