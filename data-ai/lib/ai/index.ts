// AI Integration Module
export { AIService } from './service';
export { PerplexityService } from './perplexity';
export { GeminiService } from './gemini';
export { AIResponseProcessor } from './processor';
export { AIResponseCache } from './cache';

// Types
export type {
  AIRequest,
  AIResponse,
  DashboardMode,
  Message,
  DataSource,
  Widget,
} from './types';

// Validation schemas
export {
  WidgetSchemas,
  WidgetDataSchema,
  AIResponseSchema,
  LineChartSchema,
  BarChartSchema,
  PieChartSchema,
  KPISchema,
  TableSchema,
  TextSchema,
} from './validation';

export type {
  ValidatedAIResponse,
  ValidatedWidgetData,
  WidgetType,
} from './validation';