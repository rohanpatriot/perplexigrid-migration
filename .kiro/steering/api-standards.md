---
title: API Standards
inclusion: fileMatch
fileMatchPattern: "app/api/**/*"
description: Response envelopes, validation flow, and error handling rules for PerplexiGrid API routes.
tags:
  - api
  - backend
  - standards
---

# Purpose

All API routes must produce predictable responses, enforce validation, and log meaningful telemetry. This document defines the patterns shared across the Next.js rebuild.

## Response Helpers

Always interact with `@/lib/api-response`:

```typescript
import {
  createSuccessResponse,
  createErrorResponse,
  validateRequiredFields,
  APIError,
} from '@/lib/api-response';
```

### Success

- Use `createSuccessResponse(data, status?)`.
- Default status is `200`; use `201` for creations and `204` for deletions.
- Return plain objects—no extra wrappers.

### Errors

- Throw `APIError` for business logic issues: `new APIError('Project not found', 404, 'PROJECT_NOT_FOUND')`.
- `createErrorResponse` ensures each payload includes `status`, `error`, `timestamp`.
- Unexpected errors should bubble to `createErrorResponse(error)` without leaking stack traces.

## Status Code Matrix

| Code | Scenario |
|------|----------|
| 200 | Successful `GET`/`PUT` |
| 201 | Resource creation |
| 204 | Resource deletion |
| 400 | Input validation failure |
| 401 | Authentication required |
| 403 | Authenticated but unauthorized |
| 404 | Missing resource |
| 410 | Expired share links / resources |
| 422 | Semantic validation (e.g., AI payload invalid) |
| 429 | Rate limit exceeded |
| 500 | Unexpected server error |

## Validation Workflow

1. Parse JSON body with a timeout (`TimeoutHandler.withTimeout(request.json(), 5000, ...)`).
2. Use `validateRequiredFields(body, ['field'])`; respond with 400 when missing.
3. Perform authentication using NextAuth:

```typescript
const session = await getServerSession(authOptions);
if (!session?.user?.id) {
  throw new APIError('Authentication required', 401, 'UNAUTHORIZED');
}
```

4. Authorize resource access via repositories.
5. When AI responses are involved, validate with `AIResponseSchema`/`WidgetDataSchema` and return `422` on failure.

## Logging & Metrics

- `createErrorResponse` already logs unexpected errors; include contextual metadata in `APIError` messages.
- Use `Logger`, `Metrics`, and `PerformanceMonitor` helpers where available (see `lib/monitoring.ts`).
- Never log secrets, tokens, or end-user PII.

## Testing Templates

```typescript
// Success response
expect(res.status).toBe(200);
expect(res.body).toEqual(expectedPayload);

// Error response
expect(res.status).toBe(400);
expect(res.body).toMatchObject({
  error: expect.any(String),
  status: 400,
  timestamp: expect.any(String),
});
```

## AI-specific Considerations

- Validate AI payloads with Zod; throw `APIError('Invalid AI response format', 422, 'AI_VALIDATION_ERROR')` when parsing fails.
- Use `AIResponseProcessor` for sanitization and fallback generation.
- Record metrics for provider failures (`ai.request.error`, `ai.request.fallback`).

## Cross-References

- `.kiro/steering/ai-integration-playbook.md` – streaming logic and fallback expectations.
- `.kiro/steering/tech.md` – stack overview and repository usage.
- `.kiro/specs/perplexigrid-migration/requirements.md` – Requirement 1 (Core Dashboard System) and Requirement 2 (AI Integration).
