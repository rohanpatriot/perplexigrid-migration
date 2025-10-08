import { z } from 'zod';

/**
 * Zod schemas for widget validation
 * Based on PerplexiGrid widget system documentation
 */

// Base widget data schemas for different widget types
export const LineChartDataSchema = z.object({
  title: z.string().optional(),
  xAxis: z.array(z.string()),
  series: z.array(z.object({
    name: z.string(),
    data: z.array(z.number())
  }))
});

export const BarChartDataSchema = z.object({
  title: z.string(),
  categories: z.array(z.string()),
  series: z.array(z.object({
    name: z.string(),
    data: z.array(z.number())
  }))
});

export const PieChartDataSchema = z.object({
  title: z.string(),
  labels: z.array(z.string()),
  values: z.array(z.number())
});

export const AreaChartDataSchema = z.object({
  title: z.string(),
  xAxis: z.array(z.string()),
  series: z.array(z.object({
    name: z.string(),
    data: z.array(z.number())
  }))
});

export const PlotChartDataSchema = z.object({
  title: z.string(),
  x: z.array(z.number()),
  y: z.array(z.number())
});

export const HeatMapDataSchema = z.object({
  title: z.string(),
  xLabels: z.array(z.string()),
  yLabels: z.array(z.string()),
  data: z.array(z.array(z.number()))
});

export const WordCloudDataSchema = z.object({
  title: z.string(),
  words: z.array(z.object({
    text: z.string(),
    value: z.number()
  }))
});

export const BubbleChartDataSchema = z.object({
  title: z.string(),
  bubbles: z.array(z.object({
    x: z.number(),
    y: z.number(),
    r: z.number()
  }))
});

export const TreeMapDataSchema = z.object({
  title: z.string(),
  value: z.number(),
  children: z.array(z.object({
    name: z.string(),
    value: z.number(),
    children: z.array(z.object({
      name: z.string(),
      value: z.number()
    })).optional()
  })).optional()
});

export const HistogramDataSchema = z.object({
  title: z.string(),
  bins: z.array(z.number()),
  counts: z.array(z.number())
});

export const ScatterPlotDataSchema = z.object({
  title: z.string(),
  points: z.array(z.object({
    x: z.number(),
    y: z.number()
  }))
});

export const BoxPlotDataSchema = z.object({
  title: z.string(),
  categories: z.array(z.string()),
  values: z.array(z.array(z.number()))
});

export const KPIDataSchema = z.object({
  title: z.string(),
  value: z.number(),
  trend: z.number().optional()
});

export const StatsCardDataSchema = z.object({
  title: z.string(),
  value: z.number(),
  icon: z.string().optional()
});

export const ProgressDataSchema = z.object({
  title: z.string(),
  value: z.number().min(0).max(100),
  label: z.string().optional()
});

export const GaugeDataSchema = z.object({
  title: z.string(),
  value: z.number(),
  min: z.number().default(0),
  max: z.number().default(100)
});

export const TableDataSchema = z.object({
  title: z.string(),
  columns: z.array(z.string()),
  rows: z.array(z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])))
});

export const TextDataSchema = z.object({
  title: z.string(),
  content: z.string()
});

export const SmallTextDataSchema = z.object({
  title: z.string(),
  content: z.string()
});

export const ImageDataSchema = z.object({
  title: z.string(),
  src: z.string().url(),
  alt: z.string().optional()
});

export const TimelineDataSchema = z.object({
  title: z.string(),
  events: z.array(z.object({
    date: z.string(),
    label: z.string()
  }))
});

export const MapDataSchema = z.object({
  title: z.string(),
  geoData: z.record(z.unknown())
});

// Widget type enum
export const WidgetTypeSchema = z.enum([
  'LineChart',
  'BarChart', 
  'PieChart',
  'AreaChart',
  'PlotChart',
  'HeatMap',
  'WordCloud',
  'BubbleChart',
  'TreeMap',
  'Histogram',
  'ScatterPlot',
  'BoxPlot',
  'KPI',
  'StatsCard',
  'Progress',
  'Gauge',
  'Table',
  'Text',
  'SmallText',
  'Image',
  'Timeline',
  'Map'
]);

// Widget data schema that validates based on type
export const WidgetDataSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('LineChart'), data: LineChartDataSchema }),
  z.object({ type: z.literal('BarChart'), data: BarChartDataSchema }),
  z.object({ type: z.literal('PieChart'), data: PieChartDataSchema }),
  z.object({ type: z.literal('AreaChart'), data: AreaChartDataSchema }),
  z.object({ type: z.literal('PlotChart'), data: PlotChartDataSchema }),
  z.object({ type: z.literal('HeatMap'), data: HeatMapDataSchema }),
  z.object({ type: z.literal('WordCloud'), data: WordCloudDataSchema }),
  z.object({ type: z.literal('BubbleChart'), data: BubbleChartDataSchema }),
  z.object({ type: z.literal('TreeMap'), data: TreeMapDataSchema }),
  z.object({ type: z.literal('Histogram'), data: HistogramDataSchema }),
  z.object({ type: z.literal('ScatterPlot'), data: ScatterPlotDataSchema }),
  z.object({ type: z.literal('BoxPlot'), data: BoxPlotDataSchema }),
  z.object({ type: z.literal('KPI'), data: KPIDataSchema }),
  z.object({ type: z.literal('StatsCard'), data: StatsCardDataSchema }),
  z.object({ type: z.literal('Progress'), data: ProgressDataSchema }),
  z.object({ type: z.literal('Gauge'), data: GaugeDataSchema }),
  z.object({ type: z.literal('Table'), data: TableDataSchema }),
  z.object({ type: z.literal('Text'), data: TextDataSchema }),
  z.object({ type: z.literal('SmallText'), data: SmallTextDataSchema }),
  z.object({ type: z.literal('Image'), data: ImageDataSchema }),
  z.object({ type: z.literal('Timeline'), data: TimelineDataSchema }),
  z.object({ type: z.literal('Map'), data: MapDataSchema })
]);

// Create widget request schema
export const CreateWidgetSchema = z.object({
  name: z.string().min(1, 'Widget name is required').max(100, 'Widget name cannot exceed 100 characters'),
  type: WidgetTypeSchema,
  data: z.record(z.unknown()), // Will be validated by WidgetDataSchema after type is known
  position: z.number().int().min(0).optional()
});

// Update widget request schema
export const UpdateWidgetSchema = z.object({
  name: z.string().min(1, 'Widget name is required').max(100, 'Widget name cannot exceed 100 characters').optional(),
  type: WidgetTypeSchema.optional(),
  data: z.record(z.unknown()).optional(), // Will be validated by WidgetDataSchema after type is known
  position: z.number().int().min(0).optional()
});

// Bulk position update schema
export const BulkPositionUpdateSchema = z.object({
  updates: z.array(z.object({
    id: z.string().cuid(),
    position: z.number().int().min(0)
  })).min(1, 'At least one position update is required')
});

// Widget export schema
export const WidgetExportSchema = z.object({
  format: z.enum(['png', 'pdf', 'json']),
  quality: z.number().min(0.1).max(1).default(1).optional(),
  width: z.number().int().min(100).max(4000).default(800).optional(),
  height: z.number().int().min(100).max(4000).default(600).optional()
});

/**
 * Validate widget data based on its type
 */
export function validateWidgetData(type: string, data: unknown) {
  const typeDataPair = { type, data };
  return WidgetDataSchema.parse(typeDataPair);
}

/**
 * Get the appropriate data schema for a widget type
 */
export function getWidgetDataSchema(type: string) {
  const schemaMap: Record<string, z.ZodSchema> = {
    'LineChart': LineChartDataSchema,
    'BarChart': BarChartDataSchema,
    'PieChart': PieChartDataSchema,
    'AreaChart': AreaChartDataSchema,
    'PlotChart': PlotChartDataSchema,
    'HeatMap': HeatMapDataSchema,
    'WordCloud': WordCloudDataSchema,
    'BubbleChart': BubbleChartDataSchema,
    'TreeMap': TreeMapDataSchema,
    'Histogram': HistogramDataSchema,
    'ScatterPlot': ScatterPlotDataSchema,
    'BoxPlot': BoxPlotDataSchema,
    'KPI': KPIDataSchema,
    'StatsCard': StatsCardDataSchema,
    'Progress': ProgressDataSchema,
    'Gauge': GaugeDataSchema,
    'Table': TableDataSchema,
    'Text': TextDataSchema,
    'SmallText': SmallTextDataSchema,
    'Image': ImageDataSchema,
    'Timeline': TimelineDataSchema,
    'Map': MapDataSchema
  };

  return schemaMap[type];
}

export type WidgetType = z.infer<typeof WidgetTypeSchema>;
export type CreateWidgetRequest = z.infer<typeof CreateWidgetSchema>;
export type UpdateWidgetRequest = z.infer<typeof UpdateWidgetSchema>;
export type BulkPositionUpdateRequest = z.infer<typeof BulkPositionUpdateSchema>;
export type WidgetExportRequest = z.infer<typeof WidgetExportSchema>;