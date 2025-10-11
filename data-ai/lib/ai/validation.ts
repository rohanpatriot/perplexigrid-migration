import { z } from "zod";

// Base widget schema
const BaseWidgetSchema = z.object({
  title: z.string().min(1, "Title is required"),
});

// Chart widget schemas
export const LineChartSchema = BaseWidgetSchema.extend({
  xAxis: z.array(z.string()).min(1, "xAxis must have at least one item"),
  series: z
    .array(
      z.object({
        name: z.string().min(1, "Series name is required"),
        data: z
          .array(z.number())
          .min(1, "Series data must have at least one item"),
      })
    )
    .min(1, "At least one series is required"),
});

export const BarChartSchema = BaseWidgetSchema.extend({
  categories: z
    .array(z.string())
    .min(1, "Categories must have at least one item"),
  series: z
    .array(
      z.object({
        name: z.string().min(1, "Series name is required"),
        data: z
          .array(z.number())
          .min(1, "Series data must have at least one item"),
      })
    )
    .min(1, "At least one series is required"),
});

export const PieChartSchema = BaseWidgetSchema.extend({
  labels: z.array(z.string()).min(1, "Labels must have at least one item"),
  values: z.array(z.number()).min(1, "Values must have at least one item"),
});

export const AreaChartSchema = BaseWidgetSchema.extend({
  xAxis: z.array(z.string()).min(1, "xAxis must have at least one item"),
  series: z
    .array(
      z.object({
        name: z.string().min(1, "Series name is required"),
        data: z
          .array(z.number())
          .min(1, "Series data must have at least one item"),
      })
    )
    .min(1, "At least one series is required"),
});

export const PlotChartSchema = BaseWidgetSchema.extend({
  x: z.array(z.number()).min(1, "x data must have at least one item"),
  y: z.array(z.number()).min(1, "y data must have at least one item"),
});

export const HistogramSchema = BaseWidgetSchema.extend({
  bins: z.array(z.number()).min(1, "Bins must have at least one item"),
  counts: z.array(z.number()).min(1, "Counts must have at least one item"),
});

export const ScatterPlotSchema = BaseWidgetSchema.extend({
  points: z
    .array(
      z.object({
        x: z.number(),
        y: z.number(),
      })
    )
    .min(1, "Points must have at least one item"),
});

export const BoxPlotSchema = BaseWidgetSchema.extend({
  categories: z
    .array(z.string())
    .min(1, "Categories must have at least one item"),
  values: z
    .array(z.array(z.number()))
    .min(1, "Values must have at least one array"),
});

export const HeatMapSchema = BaseWidgetSchema.extend({
  xLabels: z.array(z.string()).min(1, "xLabels must have at least one item"),
  yLabels: z.array(z.string()).min(1, "yLabels must have at least one item"),
  data: z.array(z.array(z.number())).min(1, "Data must have at least one row"),
});

export const WordCloudSchema = BaseWidgetSchema.extend({
  words: z
    .array(
      z.object({
        text: z.string().min(1, "Word text is required"),
        value: z.number().min(0, "Word value must be non-negative"),
      })
    )
    .min(1, "Words must have at least one item"),
});

export const BubbleChartSchema = BaseWidgetSchema.extend({
  bubbles: z
    .array(
      z.object({
        x: z.number(),
        y: z.number(),
        r: z.number().min(0, "Bubble radius must be non-negative"),
      })
    )
    .min(1, "Bubbles must have at least one item"),
});

export const TreemapSchema = BaseWidgetSchema.extend({
  value: z.number().min(0, "Value must be non-negative"),
  children: z
    .array(
      z.object({
        name: z.string().min(1, "Child name is required"),
        value: z.number().min(0, "Child value must be non-negative"),
        children: z
          .array(
            z.object({
              name: z.string().min(1, "Grandchild name is required"),
              value: z.number().min(0, "Grandchild value must be non-negative"),
            })
          )
          .optional(),
      })
    )
    .optional(),
});

export const KPISchema = BaseWidgetSchema.extend({
  value: z.number(),
  trend: z.number().optional(),
});

export const StatsCardSchema = BaseWidgetSchema.extend({
  value: z.number(),
  icon: z.string().optional(),
});

export const ProgressSchema = BaseWidgetSchema.extend({
  value: z.number(),
  label: z.string().optional(),
});

export const GaugeSchema = BaseWidgetSchema.extend({
  value: z.number(),
  min: z.number().optional(),
  max: z.number().optional(),
});

export const TableSchema = BaseWidgetSchema.extend({
  columns: z.array(z.string()).min(1, "Columns must have at least one item"),
  rows: z
    .array(
      z.record(
        z.string(),
        z.union([z.string(), z.number(), z.boolean(), z.null()])
      )
    )
    .min(0, "Rows must be an array"),
});

export const TextSchema = BaseWidgetSchema.extend({
  content: z.string().min(1, "Content is required"),
});

export const SmallTextSchema = BaseWidgetSchema.extend({
  content: z.string().min(1, "Content is required"),
});

export const ImageSchema = BaseWidgetSchema.extend({
  src: z.string().url("Image src must be a valid URL"),
  alt: z.string().optional(),
});

export const TimelineSchema = BaseWidgetSchema.extend({
  events: z
    .array(
      z.object({
        date: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"),
        label: z.string().min(1, "Event label is required"),
      })
    )
    .min(1, "Events must have at least one item"),
});

export const MapSchema = BaseWidgetSchema.extend({
  geoData: z.object({}).passthrough(), // Allow any geo data structure
});

// Widget type mapping
export const WidgetSchemas = {
  LineChart: LineChartSchema,
  BarChart: BarChartSchema,
  PieChart: PieChartSchema,
  AreaChart: AreaChartSchema,
  PlotChart: PlotChartSchema,
  Histogram: HistogramSchema,
  ScatterPlot: ScatterPlotSchema,
  BoxPlot: BoxPlotSchema,
  HeatMap: HeatMapSchema,
  WordCloud: WordCloudSchema,
  BubbleChart: BubbleChartSchema,
  Treemap: TreemapSchema,
  KPI: KPISchema,
  StatsCard: StatsCardSchema,
  Progress: ProgressSchema,
  Gauge: GaugeSchema,
  Table: TableSchema,
  Text: TextSchema,
  SmallText: SmallTextSchema,
  Image: ImageSchema,
  Timeline: TimelineSchema,
  Map: MapSchema,
} as const;

export type WidgetType = keyof typeof WidgetSchemas;

// Widget data schema with discriminated union
export const WidgetDataSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("LineChart"), data: LineChartSchema }),
  z.object({ type: z.literal("BarChart"), data: BarChartSchema }),
  z.object({ type: z.literal("PieChart"), data: PieChartSchema }),
  z.object({ type: z.literal("AreaChart"), data: AreaChartSchema }),
  z.object({ type: z.literal("PlotChart"), data: PlotChartSchema }),
  z.object({ type: z.literal("Histogram"), data: HistogramSchema }),
  z.object({ type: z.literal("ScatterPlot"), data: ScatterPlotSchema }),
  z.object({ type: z.literal("BoxPlot"), data: BoxPlotSchema }),
  z.object({ type: z.literal("HeatMap"), data: HeatMapSchema }),
  z.object({ type: z.literal("WordCloud"), data: WordCloudSchema }),
  z.object({ type: z.literal("BubbleChart"), data: BubbleChartSchema }),
  z.object({ type: z.literal("Treemap"), data: TreemapSchema }),
  z.object({ type: z.literal("KPI"), data: KPISchema }),
  z.object({ type: z.literal("StatsCard"), data: StatsCardSchema }),
  z.object({ type: z.literal("Progress"), data: ProgressSchema }),
  z.object({ type: z.literal("Gauge"), data: GaugeSchema }),
  z.object({ type: z.literal("Table"), data: TableSchema }),
  z.object({ type: z.literal("Text"), data: TextSchema }),
  z.object({ type: z.literal("SmallText"), data: SmallTextSchema }),
  z.object({ type: z.literal("Image"), data: ImageSchema }),
  z.object({ type: z.literal("Timeline"), data: TimelineSchema }),
  z.object({ type: z.literal("Map"), data: MapSchema }),
]);

// AI Response schema
export const AIResponseSchema = z.object({
  message: z.string().min(1, "Message is required"),
  widgets: z.array(WidgetDataSchema),
  sources: z.array(z.string().url("Source must be a valid URL")),
  mode: z.enum(["f1", "l1", "r1", "r2"]),
});

export type ValidatedAIResponse = z.infer<typeof AIResponseSchema>;
export type ValidatedWidgetData = z.infer<typeof WidgetDataSchema>;
