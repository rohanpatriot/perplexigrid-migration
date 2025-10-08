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