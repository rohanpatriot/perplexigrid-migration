/**
 * Utility functions for consistent API response handling
 */

export class APIError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string
  ) {
    super(message);
    this.name = 'APIError';
  }
}

/**
 * Create a standardized error response
 */
export function createErrorResponse(error: unknown, status: number = 500) {
  const message = error instanceof Error ? error.message : 'Unknown error';
  
  console.error('API Error:', { message, status, error });
  
  return Response.json(
    { 
      error: message, 
      status,
      timestamp: new Date().toISOString()
    },
    { status }
  );
}

/**
 * Create a standardized success response
 */
export function createSuccessResponse<T>(data: T, status: number = 200) {
  return Response.json(data, { status });
}

/**
 * Validate required fields in request body
 */
export function validateRequiredFields(
  body: any, 
  requiredFields: string[]
): string | null {
  for (const field of requiredFields) {
    if (body[field] === undefined || body[field] === null) {
      return `Missing required field: ${field}`;
    }
  }
  return null;
}