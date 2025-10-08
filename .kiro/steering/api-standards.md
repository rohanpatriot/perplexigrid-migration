---
inclusion: fileMatch
fileMatchPattern: "app/api/**/*"
---

# API Standards and Conventions

## Response Utilities

All API routes must use the standardized response utilities from `@/lib/api-response`:

### Required Imports
```typescript
import { 
  createErrorResponse, 
  createSuccessResponse, 
  validateRequiredFields, 
  APIError 
} from '@/lib/api-response';
```

### Error Handling Pattern
```typescript
export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    // 1. Validate required fields first
    const validationError = validateRequiredFields(body, ['requiredField']);
    if (validationError) {
      return createErrorResponse(validationError, 400);
    }
    
    // 2. Business logic
    const result = await businessLogic(body);
    
    // 3. Return success response
    return createSuccessResponse(result, 201);
    
  } catch (error) {
    // 4. Handle errors consistently
    if (error instanceof APIError) {
      return createErrorResponse(error, error.status);
    }
    return createErrorResponse(error);
  }
}
```

### Custom Error Throwing
Use `APIError` class for business logic errors:
```typescript
// Specific error conditions
if (!project) {
  throw new APIError('Project not found', 404, 'PROJECT_NOT_FOUND');
}

if (!hasPermission) {
  throw new APIError('Insufficient permissions', 403, 'FORBIDDEN');
}

if (validationFails) {
  throw new APIError('Invalid data format', 422, 'VALIDATION_ERROR');
}
```

## Response Format Standards

### Success Responses
- Use `createSuccessResponse(data, status)` for all success responses
- Default status is 200, use 201 for creation, 204 for deletion
- Return the actual data object, not wrapped in additional containers

### Error Responses
- All errors automatically include `error`, `status`, and `timestamp` fields
- Error messages should be user-friendly and actionable
- Include error codes for programmatic handling when needed

### Status Code Guidelines
- `200` - Successful GET, PUT operations
- `201` - Successful POST (creation)
- `204` - Successful DELETE
- `400` - Bad Request (validation errors)
- `401` - Unauthorized (not authenticated)
- `403` - Forbidden (authenticated but no permission)
- `404` - Not Found
- `410` - Gone (expired resources like share links)
- `422` - Unprocessable Entity (business logic validation)
- `500` - Internal Server Error

## Validation Standards

### Required Field Validation
Always use `validateRequiredFields()` for request body validation:
```typescript
const validationError = validateRequiredFields(body, ['name', 'email']);
if (validationError) {
  return createErrorResponse(validationError, 400);
}
```

### Authentication Checks
Use consistent authentication patterns:
```typescript
const session = await getServerSession(authOptions);
if (!session?.user?.id) {
  throw new APIError('Authentication required', 401, 'UNAUTHORIZED');
}
```

### Authorization Checks
Verify resource ownership and permissions:
```typescript
const project = await prisma.project.findUnique({
  where: { id: projectId, userId: session.user.id }
});

if (!project) {
  throw new APIError('Project not found or access denied', 404, 'PROJECT_NOT_FOUND');
}
```

## Logging Standards

- All errors are automatically logged by `createErrorResponse()`
- Include relevant context in error messages
- Use structured logging for better debugging
- Never log sensitive information (passwords, tokens, etc.)

## Testing Standards

### Error Response Testing
```typescript
// Test error responses
expect(response.status).toBe(400);
expect(response.body).toMatchObject({
  error: expect.any(String),
  status: 400,
  timestamp: expect.any(String)
});
```

### Success Response Testing
```typescript
// Test success responses
expect(response.status).toBe(200);
expect(response.body).toEqual(expectedData);
```

## AI Response Validation Standards

### Zod Schema Validation
All AI responses must be validated using the schemas from `@/lib/ai/validation`:

```typescript
import { AIResponseSchema, WidgetDataSchema } from '@/lib/ai/validation';

// Validate complete AI response
const validatedResponse = AIResponseSchema.parse(aiResponse);

// Validate individual widget data
const validatedWidget = WidgetDataSchema.parse(widgetData);
```

### Widget Type Validation
Use discriminated union for type-safe widget validation:
```typescript
// Type-safe widget handling
switch (validatedWidget.type) {
  case 'LineChart':
    // TypeScript knows this is LineChart data
    return renderLineChart(validatedWidget.data);
  case 'KPI':
    // TypeScript knows this is KPI data
    return renderKPI(validatedWidget.data);
  // ... other widget types
}
```

### Error Handling for AI Validation
```typescript
try {
  const validatedResponse = AIResponseSchema.parse(aiResponse);
  return createSuccessResponse(validatedResponse);
} catch (error) {
  if (error instanceof z.ZodError) {
    throw new APIError('Invalid AI response format', 422, 'AI_VALIDATION_ERROR');
  }
  throw error;
}
```

## Migration Notes

When migrating from the original PerplexiGrid Supabase implementation:
- Replace Supabase error handling with APIError class
- Use createErrorResponse/createSuccessResponse instead of direct Response.json()
- Maintain the same HTTP status codes and error messages for compatibility
- Preserve all existing API contracts and response structures
- **AI Integration**: Use Zod validation schemas for all AI responses to ensure type safety