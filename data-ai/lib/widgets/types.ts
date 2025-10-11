// Widget type definitions based on original PerplexiGrid patterns
export interface BaseWidgetData {
  title: string;
}

// Chart widget data types
export interface LineChartData extends BaseWidgetData {
  xAxis: string[];
  series: { name: string; data: number[] }[];
}

export interface BarChartData extends BaseWidgetData {
  categories: string[];
  series: { name: string; data: number[] }[];
}

export interface PieChartData extends BaseWidgetData {
  labels: string[];
  values: number[];
}

export interface AreaChartData extends BaseWidgetData {
  xAxis: string[];
  series: { name: string; data: number[] }[];
}

export interface PlotChartData extends BaseWidgetData {
  x: number[];
  y: number[];
}

// Advanced chart data types
export interface HistogramData extends BaseWidgetData {
  bins: number[];
  counts: number[];
}

export interface ScatterPlotData extends BaseWidgetData {
  points: { x: number; y: number }[];
}

export interface BoxPlotData extends BaseWidgetData {
  categories: string[];
  values: number[][];
}

export interface HeatMapData extends BaseWidgetData {
  xLabels: string[];
  yLabels: string[];
  data: number[][];
}

export interface WordCloudData extends BaseWidgetData {
  words: { text: string; value: number }[];
}

export interface BubbleChartData extends BaseWidgetData {
  bubbles: { x: number; y: number; r: number }[];
}

export interface TreemapData extends BaseWidgetData {
  value: number;
  children?: Array<{
    name: string;
    value: number;
    children?: Array<{ name: string; value: number }>;
  }>;
}

// Metric and display widget data types
export interface KPIData extends BaseWidgetData {
  value: number;
  trend?: number;
}

export interface StatsCardData extends BaseWidgetData {
  value: number;
  icon?: string;
}

export interface ProgressData extends BaseWidgetData {
  value: number;
  label?: string;
}

export interface GaugeData extends BaseWidgetData {
  value: number;
  min?: number;
  max?: number;
}

export interface TableData extends BaseWidgetData {
  columns: string[];
  rows: Record<string, string | number | boolean | null>[];
}

export interface TextData extends BaseWidgetData {
  content: string;
}

export interface SmallTextData extends BaseWidgetData {
  content: string;
}

export interface ImageData extends BaseWidgetData {
  src: string;
  alt?: string;
}

export interface TimelineData extends BaseWidgetData {
  events: { date: string; label: string }[];
}

export interface MapData extends BaseWidgetData {
  geoData: object;
}

// Widget type mapping
export interface WidgetTypeMap {
  LineChart: LineChartData;
  BarChart: BarChartData;
  PieChart: PieChartData;
  AreaChart: AreaChartData;
  PlotChart: PlotChartData;
  Histogram: HistogramData;
  ScatterPlot: ScatterPlotData;
  BoxPlot: BoxPlotData;
  HeatMap: HeatMapData;
  WordCloud: WordCloudData;
  BubbleChart: BubbleChartData;
  Treemap: TreemapData;
  KPI: KPIData;
  StatsCard: StatsCardData;
  Progress: ProgressData;
  Gauge: GaugeData;
  Table: TableData;
  Text: TextData;
  SmallText: SmallTextData;
  Image: ImageData;
  Timeline: TimelineData;
  Map: MapData;
}

export type WidgetType = keyof WidgetTypeMap;

// Widget size constraints based on original patterns
export interface WidgetSizeConstraints {
  minW: number;
  minH: number;
  maxW?: number;
  maxH?: number;
}

export const widgetSizeConstraints: Record<WidgetType, WidgetSizeConstraints> = {
  LineChart: { minW: 4, minH: 6, maxW: 12, maxH: 12 },
  BarChart: { minW: 4, minH: 6, maxW: 12, maxH: 12 },
  PieChart: { minW: 4, minH: 6, maxW: 6, maxH: 12 },
  AreaChart: { minW: 4, minH: 6, maxW: 10, maxH: 12 },
  PlotChart: { minW: 4, minH: 6, maxW: 10, maxH: 12 },
  Histogram: { minW: 4, minH: 6, maxW: 10, maxH: 12 },
  ScatterPlot: { minW: 4, minH: 6, maxW: 10, maxH: 12 },
  BoxPlot: { minW: 4, minH: 6, maxW: 10, maxH: 10 },
  HeatMap: { minW: 4, minH: 6, maxW: 10, maxH: 10 },
  WordCloud: { minW: 4, minH: 6, maxW: 10, maxH: 12 },
  BubbleChart: { minW: 4, minH: 6, maxW: 10, maxH: 12 },
  Treemap: { minW: 4, minH: 6, maxW: 10, maxH: 12 },
  KPI: { minW: 2, minH: 3, maxW: 4, maxH: 4 },
  StatsCard: { minW: 2, minH: 6, maxW: 4, maxH: 10 },
  Progress: { minW: 4, minH: 3, maxW: 12, maxH: 8 },
  Gauge: { minW: 4, minH: 6, maxW: 6, maxH: 6 },
  Table: { minW: 4, minH: 6 },
  Text: { minW: 4, minH: 6 },
  SmallText: { minW: 2, minH: 3 },
  Image: { minW: 4, minH: 6 },
  Timeline: { minW: 2, minH: 6, maxW: 6, maxH: 12 },
  Map: { minW: 4, minH: 6, maxW: 12, maxH: 12 },
};

// Widget configuration interface
export interface WidgetConfig<K extends WidgetType = WidgetType> {
  id: string;
  name: string;
  type: K;
  data: WidgetTypeMap[K];
  x?: number;
  y?: number;
  w?: number;
  h?: number;
}

// Widget props interface
export interface WidgetProps<T extends BaseWidgetData> {
  data: T;
  id: string;
  onEdit?: () => void;
  onDelete?: () => void;
  onReference?: (id: string) => void;
  readonly?: boolean;
}

// Utility function to get widget size constraints
export function getWidgetSizeConstraints<K extends WidgetType>(
  type: K
): WidgetSizeConstraints {
  return widgetSizeConstraints[type];
}