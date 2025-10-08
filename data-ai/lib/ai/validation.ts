import { z } from 'zod';

// Base widget schema
const BaseWidgetSchema = z.object({
  title: z.string().min(1, 'Title is required'),
});

// Chart widget schemas
export const LineChartSchema = BaseWidgetSchema.extend({
  xAxis: z.array(z.string()).min(1, 'xAxis must have at least one item'),
  series: z.array(z.object({
    name: z.string().min(1, 'Series name is required'),
    data: z.array(z.number()).min(1, 'Series data must have at least one item'),
  })).min(1, 'At least one series is required'),
});

export const BarChartSchema = BaseWidgetSchema.extend({
  categories: z.array(z.string()).min(1, 'Categories must have at least one item'),
  series: z.array(z.object({
    name: z.string().min(1, 'Series name is required'),
    data: z.array(z.number()).min(1, 'Series data must have at least one item'),
  })).min(1, 'At least one series is required'),
});

export const PieChartSchema = BaseWidgetSchema.extend({
  labels: z.array(z.string()).min(1, 'Labels must have at least one item'),
  values: z.array(z.number()).min(1, 'Values must have at least one item'),
});

export const KPISchema = BaseWidgetSchema.extend({
  value: z.number(),
  trend: z.number().optional(),
});

export const TableSchema = BaseWidgetSchema.extend({
  columns: z.array(z.string()).min(1, 'Columns must have at least one item'),
  rows: z.array(z.record(z.string(), z.union([
    z.string(),
    z.number(),
    z.boolean(),
    z.null(),
  ]))).min(0, 'Rows must be an array'),
});

export const TextSchema = BaseWidgetSchema.extend({
  content: z.string().min(1, 'Content is required'),
});

// Widget type mapping
export const WidgetSchemas = {
  LineChart: LineChartSchema,
  BarChart: BarChartSchema,
  PieChart: PieChartSchema,
  KPI: KPISchema,
  Table: TableSchema,
  Text: TextSchema,
} as const;

export type WidgetType = keyof typeof WidgetSchemas;/
/ Widget data schema with discriminated union
export const WidgetDataSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('LineChart'), data: LineChartSchema }),
  z.object({ type: z.literal('BarChart'), data: BarChartSchema }),
  z.object({ type: z.literal('PieChart'), data: PieChartSchema }),
  z.object({ type: z.literal('KPI'), data: KPISchema }),
  z.object({ type: z.literal('Table'), data: TableSchema }),
  z.object({ type: z.literal('Text'), data: TextSchema }),
]);

// AI Response schema
export const AIResponseSchema = z.object({
  message: z.string().min(1, 'Message is required'),
  widgets: z.array(WidgetDataSchema),
  sources: z.array(z.string().url('Source must be a valid URL')),
  mode: z.enum(['f1', 'l1', 'r1', 'r2']),
});

export type ValidatedAIResponse = z.infer<typeof AIResponseSchema>;
export type ValidatedWidgetData = z.infer<typeof WidgetDataSchema>;