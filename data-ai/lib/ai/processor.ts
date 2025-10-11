import { AIResponse } from './types';
import { AIResponseSchema, WidgetSchemas, ValidatedAIResponse } from './validation';
import { APIError } from '../api-response';

export class AIResponseProcessor {
  /**
   * Validate and process AI response
   */
  static async processResponse(response: AIResponse): Promise<ValidatedAIResponse> {
    try {
      // First, validate the overall structure
      const validatedResponse = AIResponseSchema.parse(response);

      // Then validate each widget individually and provide detailed error info
      const processedWidgets = [];
      const errors: string[] = [];

      for (let i = 0; i < validatedResponse.widgets.length; i++) {
        const widget = validatedResponse.widgets[i];
        
        try {
          // Validate widget data against its specific schema
          const schema = WidgetSchemas[widget.type as keyof typeof WidgetSchemas];
          if (!schema) {
            errors.push(`Widget ${i + 1}: Unknown widget type '${widget.type}'`);
            continue;
          }

          const validatedData = schema.parse(widget.data);
          processedWidgets.push({
            type: widget.type,
            data: validatedData,
          });
        } catch (error) {
          if (error instanceof Error) {
            errors.push(`Widget ${i + 1} (${widget.type}): ${error.message}`);
          } else {
            errors.push(`Widget ${i + 1} (${widget.type}): Validation failed`);
          }
        }
      }

      // If there are validation errors, throw with details
      if (errors.length > 0) {
        throw new APIError(
          `Widget validation failed:\n${errors.join('\n')}`,
          400
        );
      }

      return {
        ...validatedResponse,
        widgets: processedWidgets,
      };
    } catch (error) {
      console.error('AI response processing failed:', error);
      
      if (error instanceof APIError) {
        throw error;
      }
      
      throw new APIError(
        `Invalid AI response format: ${error instanceof Error ? error.message : 'Unknown error'}`,
        400
      );
    }
  }

  /**
   * Sanitize widget data to prevent XSS and other security issues
   */
  static sanitizeWidgetData(widget: any): any {
    if (!widget || typeof widget !== 'object') {
      return widget;
    }

    const sanitized = { ...widget };

    // Sanitize text content
    if (typeof sanitized.content === 'string') {
      sanitized.content = this.sanitizeText(sanitized.content);
    }

    if (typeof sanitized.title === 'string') {
      sanitized.title = this.sanitizeText(sanitized.title);
    }

    // Sanitize array of strings
    if (Array.isArray(sanitized.labels)) {
      sanitized.labels = sanitized.labels.map((label: any) => 
        typeof label === 'string' ? this.sanitizeText(label) : label
      );
    }

    if (Array.isArray(sanitized.categories)) {
      sanitized.categories = sanitized.categories.map((cat: any) => 
        typeof cat === 'string' ? this.sanitizeText(cat) : cat
      );
    }

    if (Array.isArray(sanitized.xAxis)) {
      sanitized.xAxis = sanitized.xAxis.map((axis: any) => 
        typeof axis === 'string' ? this.sanitizeText(axis) : axis
      );
    }

    // Sanitize series data
    if (Array.isArray(sanitized.series)) {
      sanitized.series = sanitized.series.map((series: any) => ({
        ...series,
        name: typeof series.name === 'string' ? this.sanitizeText(series.name) : series.name,
      }));
    }

    // Sanitize table data
    if (Array.isArray(sanitized.columns)) {
      sanitized.columns = sanitized.columns.map((col: any) => 
        typeof col === 'string' ? this.sanitizeText(col) : col
      );
    }

    if (Array.isArray(sanitized.rows)) {
      sanitized.rows = sanitized.rows.map((row: any) => {
        if (typeof row === 'object' && row !== null) {
          const sanitizedRow: any = {};
          for (const [key, value] of Object.entries(row)) {
            sanitizedRow[key] = typeof value === 'string' ? this.sanitizeText(value) : value;
          }
          return sanitizedRow;
        }
        return row;
      });
    }

    return sanitized;
  }

  /**
   * Basic text sanitization
   */
  private static sanitizeText(text: string): string {
    return text
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;')
      .replace(/\//g, '&#x2F;');
  }

  /**
   * Create fallback response for failed AI requests
   */
  static createFallbackResponse(error: string, mode: string): ValidatedAIResponse {
    return {
      message: 'Unable to generate dashboard content',
      widgets: [
        {
          type: 'Text',
          data: {
            title: 'Error',
            content: `Failed to generate dashboard: ${error}. Please try again with a different query.`,
          },
        },
      ],
      sources: [],
      mode: mode as any,
    };
  }

  /**
   * Attempt to recover from partial AI response failures
   */
  static attemptPartialRecovery(response: any): ValidatedAIResponse | null {
    try {
      // Try to extract valid widgets even if the overall response is malformed
      const widgets = [];
      const errors: string[] = [];

      if (response && typeof response === 'object') {
        // Try to find widgets array
        let widgetsArray = response.widgets;
        if (!Array.isArray(widgetsArray)) {
          // Look for widgets in other possible locations
          if (response.data && Array.isArray(response.data.widgets)) {
            widgetsArray = response.data.widgets;
          } else if (response.result && Array.isArray(response.result.widgets)) {
            widgetsArray = response.result.widgets;
          }
        }

        if (Array.isArray(widgetsArray)) {
          for (let i = 0; i < widgetsArray.length; i++) {
            const widget = widgetsArray[i];
            
            try {
              // Try to validate and fix common issues
              const fixedWidget = this.attemptWidgetFix(widget);
              if (fixedWidget) {
                const schema = WidgetSchemas[fixedWidget.type as keyof typeof WidgetSchemas];
                if (schema) {
                  const validatedData = schema.parse(fixedWidget.data);
                  widgets.push({
                    type: fixedWidget.type,
                    data: validatedData,
                  });
                }
              }
            } catch (error) {
              errors.push(`Widget ${i + 1}: ${error instanceof Error ? error.message : 'Invalid'}`);
            }
          }
        }

        // If we recovered at least one widget, return partial success
        if (widgets.length > 0) {
          return {
            message: response.message || `Partially recovered ${widgets.length} widget(s)${errors.length > 0 ? ` (${errors.length} failed)` : ''}`,
            widgets,
            sources: Array.isArray(response.sources) ? response.sources : [],
            mode: response.mode || 'f1',
          };
        }
      }

      return null;
    } catch (error) {
      console.error('Partial recovery failed:', error);
      return null;
    }
  }

  /**
   * Attempt to fix common widget data issues
   */
  private static attemptWidgetFix(widget: any): any | null {
    if (!widget || typeof widget !== 'object') {
      return null;
    }

    const fixed = { ...widget };

    // Ensure widget has required fields
    if (!fixed.type || !fixed.data) {
      return null;
    }

    // Fix common data issues
    if (typeof fixed.data !== 'object') {
      return null;
    }

    const data = { ...fixed.data };

    // Ensure title exists
    if (!data.title || typeof data.title !== 'string') {
      data.title = `${fixed.type} Widget`;
    }

    // Fix numeric values that might be strings
    if (typeof data.value === 'string' && !isNaN(Number(data.value))) {
      data.value = Number(data.value);
    }

    // Fix array data
    if (Array.isArray(data.values)) {
      data.values = data.values.map((v: any) => 
        typeof v === 'string' && !isNaN(Number(v)) ? Number(v) : v
      );
    }

    if (Array.isArray(data.data)) {
      data.data = data.data.map((v: any) => 
        typeof v === 'string' && !isNaN(Number(v)) ? Number(v) : v
      );
    }

    // Fix series data
    if (Array.isArray(data.series)) {
      data.series = data.series.map((series: any) => {
        if (typeof series === 'object' && series !== null) {
          return {
            ...series,
            data: Array.isArray(series.data) 
              ? series.data.map((v: any) => typeof v === 'string' && !isNaN(Number(v)) ? Number(v) : v)
              : series.data
          };
        }
        return series;
      });
    }

    return {
      type: fixed.type,
      data: data,
    };
  }

  /**
   * Create intelligent fallback based on request context
   */
  static createIntelligentFallback(
    error: string, 
    mode: string, 
    context?: any
  ): ValidatedAIResponse {
    const widgets = [];

    // Add context-aware fallback widgets
    if (context?.dataSources && context.dataSources.length > 0) {
      widgets.push({
        type: 'Text',
        data: {
          title: 'Data Sources Available',
          content: `Found ${context.dataSources.length} data source(s): ${context.dataSources.map((ds: any) => ds.name).join(', ')}. Try asking for specific visualizations of this data.`,
        },
      });
    }

    if (context?.currentWidgets && context.currentWidgets.length > 0) {
      widgets.push({
        type: 'Text',
        data: {
          title: 'Current Dashboard',
          content: `Your dashboard has ${context.currentWidgets.length} widget(s). You can ask me to modify existing widgets or add new ones.`,
        },
      });
    }

    // Add helpful suggestions based on mode
    const suggestions = this.getSuggestionsForMode(mode);
    if (suggestions.length > 0) {
      widgets.push({
        type: 'Text',
        data: {
          title: 'Suggestions',
          content: suggestions.join('\n• '),
        },
      });
    }

    // If no context-specific widgets, add generic help
    if (widgets.length === 0) {
      widgets.push({
        type: 'Text',
        data: {
          title: 'How to Get Started',
          content: 'Try asking for specific visualizations like "Create a bar chart of sales by month" or "Show me a KPI for total revenue".',
        },
      });
    }

    return {
      message: `Unable to process request: ${error}`,
      widgets,
      sources: [],
      mode: mode as any,
    };
  }

  /**
   * Get mode-specific suggestions
   */
  private static getSuggestionsForMode(mode: string): string[] {
    const suggestions = {
      f1: [
        'Ask for specific chart types (bar, line, pie)',
        'Request KPIs or metrics',
        'Ask for data analysis or insights',
      ],
      l1: [
        'Keep requests simple and specific',
        'Ask for basic charts only',
        'Focus on essential visualizations',
      ],
      r1: [
        'Reference your existing widgets',
        'Ask to modify or add to current dashboard',
        'Request updates based on new data',
      ],
      r2: [
        'Specify which widget to modify',
        'Ask for specific changes to existing widgets',
        'Reference widgets by their titles',
      ],
    };

    return suggestions[mode as keyof typeof suggestions] || suggestions.f1;
  }

  /**
   * Merge multiple AI responses (for combining results)
   */
  static mergeResponses(responses: ValidatedAIResponse[]): ValidatedAIResponse {
    if (responses.length === 0) {
      throw new APIError('No responses to merge', 400);
    }

    if (responses.length === 1) {
      return responses[0];
    }

    const merged: ValidatedAIResponse = {
      message: responses.map(r => r.message).join(' '),
      widgets: responses.flatMap(r => r.widgets),
      sources: [...new Set(responses.flatMap(r => r.sources))], // Remove duplicates
      mode: responses[0].mode, // Use the first response's mode
    };

    return merged;
  }
}