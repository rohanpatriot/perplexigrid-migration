/**
 * Request validation utilities for production safety
 */

import type { ZodSchema } from 'zod';
import { Logger, Metrics } from './monitoring';

export interface RequestLimits {
  maxBodySize?: number;
  maxQueryLength?: number;
  maxFileSize?: number;
  timeout?: number;
  allowedMimeTypes?: string[];
}

export const DEFAULT_LIMITS: Required<RequestLimits> = {
  maxBodySize: 10 * 1024 * 1024, // 10MB
  maxQueryLength: 10000, // 10k characters
  maxFileSize: 50 * 1024 * 1024, // 50MB
  timeout: 30000, // 30 seconds
  allowedMimeTypes: [
    'application/json',
    'text/plain',
    'text/csv',
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
  ],
};

export class RequestValidator {
  /**
   * Validate request body size
   */
  static validateBodySize(
    body: string | Buffer | ArrayBuffer,
    maxSize: number = DEFAULT_LIMITS.maxBodySize
  ): { valid: boolean; error?: string; size: number } {
    let size: number;

    if (typeof body === 'string') {
      size = Buffer.byteLength(body, 'utf8');
    } else if (Buffer.isBuffer(body)) {
      size = body.length;
    } else if (body instanceof ArrayBuffer) {
      size = body.byteLength;
    } else {
      return { valid: false, error: 'Invalid body type', size: 0 };
    }

    if (size > maxSize) {
      Metrics.increment('request.validation.body_size_exceeded');
      return {
        valid: false,
        error: `Request body too large: ${size} bytes (max: ${maxSize} bytes)`,
        size,
      };
    }

    return { valid: true, size };
  }

  /**
   * Validate query string length
   */
  static validateQueryLength(
    query: string,
    maxLength: number = DEFAULT_LIMITS.maxQueryLength
  ): { valid: boolean; error?: string; length: number } {
    const length = query.length;

    if (length > maxLength) {
      Metrics.increment('request.validation.query_length_exceeded');
      return {
        valid: false,
        error: `Query too long: ${length} characters (max: ${maxLength} characters)`,
        length,
      };
    }

    return { valid: true, length };
  }

  /**
   * Validate file upload
   */
  static validateFile(
    file: File,
    limits: Partial<RequestLimits> = {}
  ): { valid: boolean; error?: string } {
    const finalLimits = { ...DEFAULT_LIMITS, ...limits };

    // Check file size
    if (file.size > finalLimits.maxFileSize) {
      Metrics.increment('request.validation.file_size_exceeded');
      return {
        valid: false,
        error: `File too large: ${file.size} bytes (max: ${finalLimits.maxFileSize} bytes)`,
      };
    }

    // Check MIME type
    if (!finalLimits.allowedMimeTypes.includes(file.type)) {
      Metrics.increment('request.validation.invalid_mime_type');
      return {
        valid: false,
        error: `Invalid file type: ${file.type}. Allowed types: ${finalLimits.allowedMimeTypes.join(', ')}`,
      };
    }

    return { valid: true };
  }

  /**
   * Validate JSON structure
   */
  static validateJSON<T = unknown>(
    jsonString: string,
    schema?: ZodSchema<T>
  ): { valid: boolean; error?: string; data?: T } {
    try {
      const parsed = JSON.parse(jsonString) as unknown;

      if (!schema) {
        return { valid: true, data: parsed as T };
      }

      const result = schema.safeParse(parsed);
      if (!result.success) {
        Metrics.increment('request.validation.invalid_json_schema');
        const flattened = result.error.flatten();
        const fieldMessages = Object.values(flattened.fieldErrors)
          .flat()
          .filter((message): message is string => Boolean(message));
        const formMessages = flattened.formErrors ?? [];
        const combinedMessages = [...formMessages, ...fieldMessages];

        return {
          valid: false,
          error:
            combinedMessages.join('; ') ||
            'Invalid JSON payload structure',
        };
      }

      return { valid: true, data: result.data };
    } catch (error) {
      Metrics.increment('request.validation.invalid_json');
      return {
        valid: false,
        error: `Invalid JSON: ${error instanceof Error ? error.message : 'Parse error'}`,
      };
    }
  }

  /**
   * Sanitize user input
   */
  static sanitizeInput(input: string): string {
    return input
      .replace(/[<>]/g, '') // Remove potential HTML tags
      .replace(/javascript:/gi, '') // Remove javascript: URLs
      .replace(/on\w+=/gi, '') // Remove event handlers
      .trim();
  }

  /**
   * Validate and sanitize AI query
   */
  static validateAIQuery(query: string): { valid: boolean; error?: string; sanitized?: string } {
    // Check length
    const lengthValidation = this.validateQueryLength(query);
    if (!lengthValidation.valid) {
      return lengthValidation;
    }

    // Sanitize input
    const sanitized = this.sanitizeInput(query);

    // Check for suspicious patterns
    const suspiciousPatterns = [
      /\b(eval|exec|system|shell_exec)\b/i,
      /\b(drop|delete|truncate|alter)\s+table\b/i,
      /<script[^>]*>/i,
      /javascript:/i,
    ];

    for (const pattern of suspiciousPatterns) {
      if (pattern.test(sanitized)) {
        Metrics.increment('request.validation.suspicious_query');
        Logger.warn('Suspicious query detected', { query: sanitized });
        return {
          valid: false,
          error: 'Query contains potentially harmful content',
        };
      }
    }

    return { valid: true, sanitized };
  }
}

export class TimeoutHandler {
  /**
   * Create a timeout promise that rejects after specified time
   */
  static createTimeout(ms: number, message?: string): Promise<never> {
    return new Promise((_, reject) => {
      setTimeout(() => {
        reject(new Error(message || `Operation timed out after ${ms}ms`));
      }, ms);
    });
  }

  /**
   * Race a promise against a timeout
   */
  static withTimeout<T>(
    promise: Promise<T>,
    timeoutMs: number,
    timeoutMessage?: string
  ): Promise<T> {
    return Promise.race([
      promise,
      this.createTimeout(timeoutMs, timeoutMessage),
    ]);
  }

  /**
   * Create an AbortController that times out
   */
  static createAbortController(timeoutMs: number): {
    controller: AbortController;
    timeout: NodeJS.Timeout;
  } {
    const controller = new AbortController();
    const timeout = setTimeout(() => {
      controller.abort();
    }, timeoutMs);

    return { controller, timeout };
  }

  /**
   * Wrap a fetch request with timeout
   */
  static async fetchWithTimeout(
    url: string,
    options: RequestInit = {},
    timeoutMs: number = DEFAULT_LIMITS.timeout
  ): Promise<Response> {
    const { controller, timeout } = this.createAbortController(timeoutMs);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });

      clearTimeout(timeout);
      return response;
    } catch (error) {
      clearTimeout(timeout);
      
      if (error instanceof Error && error.name === 'AbortError') {
        Metrics.increment('request.timeout');
        throw new Error(`Request timed out after ${timeoutMs}ms`);
      }
      
      throw error;
    }
  }
}

/**
 * Middleware for request validation
 */
export function withRequestValidation(
  limits: Partial<RequestLimits> = {},
  options: {
    validateBody?: boolean;
    validateQuery?: boolean;
    sanitizeInput?: boolean;
  } = {}
) {
  const finalLimits = { ...DEFAULT_LIMITS, ...limits };
  const { validateBody = true, validateQuery = true, sanitizeInput = true } = options;

  return function validationMiddleware(
    handler: (request: Request) => Promise<Response>
  ) {
    return async function (request: Request): Promise<Response> {
      try {
        // Validate request body size if applicable
        if (validateBody && (request.method === 'POST' || request.method === 'PUT')) {
          const contentLength = request.headers.get('content-length');
          if (contentLength) {
            const size = parseInt(contentLength, 10);
            if (size > finalLimits.maxBodySize) {
              Metrics.increment('request.validation.rejected');
              return new Response(
                JSON.stringify({
                  error: `Request body too large: ${size} bytes (max: ${finalLimits.maxBodySize} bytes)`,
                }),
                {
                  status: 413,
                  headers: { 'Content-Type': 'application/json' },
                }
              );
            }
          }
        }

        // Validate and sanitize query parameters
        if (validateQuery) {
          try {
            const url = new URL(request.url);
            const queryString = url.search;

            const queryLengthValidation = this.validateQueryLength(
              queryString,
              finalLimits.maxQueryLength
            );

            if (!queryLengthValidation.valid) {
              Metrics.increment('request.validation.rejected');
              return new Response(
                JSON.stringify({
                  error: queryLengthValidation.error,
                }),
                {
                  status: 414,
                  headers: { 'Content-Type': 'application/json' },
                }
              );
            }

            if (sanitizeInput) {
              for (const [key, value] of url.searchParams.entries()) {
                const sanitized = this.sanitizeInput(value);
                if (sanitized !== value) {
                  Metrics.increment('request.validation.suspicious_query');
                  Logger.warn('Suspicious query parameter detected', {
                    key,
                    value,
                  });
                  return new Response(
                    JSON.stringify({
                      error: 'Query contains potentially harmful content',
                    }),
                    {
                      status: 400,
                      headers: { 'Content-Type': 'application/json' },
                    }
                  );
                }
              }
            }
          } catch (error) {
            Logger.warn('Failed to validate query parameters', {
              error: error instanceof Error ? error.message : 'Unknown error',
            });
          }
        }

        // Add timeout to the request handler
        const timeoutPromise = TimeoutHandler.withTimeout(
          handler(request),
          finalLimits.timeout,
          `Request handler timed out after ${finalLimits.timeout}ms`
        );

        return await timeoutPromise;
      } catch (error) {
        Logger.error('Request validation error', error instanceof Error ? error : undefined);
        Metrics.increment('request.validation.error');

        if (error instanceof Error && error.message.includes('timed out')) {
          return new Response(
            JSON.stringify({
              error: 'Request timed out',
              timeout: finalLimits.timeout,
            }),
            {
              status: 408,
              headers: { 'Content-Type': 'application/json' },
            }
          );
        }

        return new Response(
          JSON.stringify({
            error: 'Request validation failed',
            message: error instanceof Error ? error.message : 'Unknown error',
          }),
          {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      }
    };
  };
}
