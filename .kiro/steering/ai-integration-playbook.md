---
title: AI Integration Playbook
inclusion: fileMatch
fileMatchPattern: "lib/ai/**/*"
description: Guidance for Perplexity Sonar, Gemini fallback, and AI response validation across the PerplexiGrid rebuild.
tags:
  - ai
  - backend
  - streaming
---

# Purpose

The AI layer translates natural-language prompts into validated dashboard artifacts. It must stream reliable responses, guard against malformed output, and gracefully degrade when providers fail. This playbook documents the integration points, operational modes, and validation requirements that keep AI contributions trustworthy.

## Responsibilities

- Orchestrate Perplexity Sonar (primary) and Gemini Flash 2.5 (fallback).
- Maintain four operational modes (f1, l1, r1, r2) with dedicated system prompts.
- Validate responses with Zod before mutating state or persisting widgets.
- Persist chat history, widgets, and data source mutations with repository helpers.
- Expose structured errors and metrics for observability.

## Provider Integration

| Provider          | Location               | Notes                                                                                                                                                     |
| ----------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Perplexity Sonar  | `lib/ai/perplexity.ts` | **IMPLEMENTED**: Full service with 4 modes (f1, l1, r1, r2), comprehensive prompts for all 22 widget types, and hardened error handling. Requires `PERPLEXITY_API_KEY`. |
| Gemini Flash 2.5  | `lib/ai/gemini.ts`     | Initialized via `@ai-sdk/google-vertex`. Requires `GOOGLE_CLOUD_PROJECT_ID` & `GOOGLE_CLOUD_LOCATION`.                                                    |
| AI Service Facade | `lib/ai/service.ts`    | **IMPLEMENTED**: Automatic fallback orchestration with `streamWithFallback()`, shared `AIResponseHandler` persistence, provider health testing, and comprehensive monitoring. |

### Streaming Pattern (Vercel AI SDK)

```typescript
const result = streamText({
  model: perplexity("sonar-pro"),
  system: systemPrompt,
  messages: [{ role: "user", content: userPrompt }],
  abortSignal: request.signal,
  onStart: () => Metrics.increment("ai.request.started", { mode }),
  onError: ({ error }) =>
    Logger.error("AI stream error", error, { mode, projectId }),
  onFinish: async (result) => {
    // Only process if not aborted to avoid partial data corruption
    if (!result.isAborted) {
      await AIResponseHandler.processAndPersist(result.text, {
        projectId,
        userId,
        requestId,
        mode,
      });
    } else {
      Logger.info("Stream was aborted, skipping response processing", {
        mode,
        projectId,
        provider: "perplexity",
      });
    }
  },
});

return result.toUIMessageStreamResponse();
```

**Important:**

- `onError` receives an object—always destructure (`{ error }`) to capture the real exception for logging and metrics. **FIXED** in `app/api/ai/sonar/[mode]/route.ts`.
- **Always check `result.isAborted`** in `onFinish` before processing responses to prevent partial data corruption when users cancel requests mid-stream.

## Operational Modes

| Mode | Trigger                       | Behavior                                    | Prompt Context                                               |
| ---- | ----------------------------- | ------------------------------------------- | ------------------------------------------------------------ |
| `f1` | First prompt for a project    | Full dashboard generation, web data allowed | Data sources + instructions; fetch external sources.         |
| `l1` | Lightweight surfaces / embeds | Minimal widgets using only provided data    | Data sources only; `sources` array must be empty.            |
| `r1` | Follow-up refinements         | Regenerate dashboard with history           | Chat history + previous widgets.                             |
| `r2` | Focused edit                  | Modify targeted widget(s) only              | Chat history + previous widgets + referenced widget payload. |

System prompts live in `lib/ai/perplexity.ts`. Keep placeholders (`{{userMessage}}`, `{{structuredDataSource}}`, etc.) intact when editing.

## Validation Pipeline

1. **Schema Enforcement** – `AIResponseProcessor.processResponse()` parses and validates the response using `AIResponseSchema` and widget discriminated unions.
2. **Sanitization** – Text fields undergo neutralization to prevent XSS; extend sanitizers as richer content types arrive.
3. **Response Handling** – `AIResponseHandler.processAndPersist()` orchestrates validation, persistence, and error recovery for streaming responses.
4. **Persistence** – Validated widgets and sources are automatically saved to database with proper position management and duplicate detection.
5. **Fallbacks** – Use `AIResponseProcessor.createFallbackResponse()` or `createIntelligentFallback()` when validation fails or providers error.

If Zod validation fails, return HTTP `422` with `AI_VALIDATION_ERROR`. Do not stream invalid payloads to the client.

### AI Response Handler

The `AIResponseHandler` class (`lib/ai/response-handler.ts`) provides a complete solution for processing AI responses:

```typescript
// In streaming onFinish callback
const validatedResponse = await AIResponseHandler.processAndPersist(
  text, // Raw AI response
  {
    projectId,
    userId: session.user.id,
    requestId,
    mode,
  }
);
```

**Features:**

- Automatic JSON parsing with markdown cleanup
- Zod validation using `AIResponseProcessor`
- Widget persistence with position management
- Data source persistence with duplicate detection
- Comprehensive error handling and partial recovery
- Structured logging and metrics collection
- Fallback response generation for failures

## Abort Handling & Request Cancellation

**CRITICAL**: Always check `result.isAborted` before processing AI responses to prevent data corruption:

```typescript
onFinish: async (result) => {
  if (!result.isAborted) {
    // Safe to process and persist response
    await AIResponseHandler.processAndPersist(result.text, context);
  } else {
    // Log the abort for debugging but don't persist partial data
    Logger.info("Stream aborted, skipping processing", { mode, projectId });
  }
};
```

**Why this matters:**

- Users can cancel requests mid-stream (browser navigation, tab close, explicit cancel)
- Processing aborted responses can create partial widgets or corrupted dashboard state
- Database writes should only occur for complete, successful responses
- Proper abort logging helps debug user experience issues

**Implementation:** Applied to both `AIService.streamWithPerplexity()` and `AIService.streamWithGemini()` in `lib/ai/service.ts`.

## Caching & Rate Limiting

- `lib/ai/cache.ts` fingerprints by project, query, widgets, and data sources. Always invalidate via `invalidateOnWidgetChange`/`invalidateOnDataSourceChange`.
- `lib/rate-limit.ts` enforces per-user quotas with `RATE_LIMIT_CONFIGS` (heavier limits for `f1`). Include `X-RateLimit-*` headers in responses.

## Gemini Fallback

**IMPLEMENTED**: The `AIService.streamWithFallback()` method provides automatic fallback:

- When Perplexity errors, the system automatically attempts Gemini Flash 2.0 Experimental
- Both providers use the same `streamText()` pattern with identical system prompts
- Comprehensive metrics track fallback triggers, successes, and failures
- Health endpoint (`/api/ai/health`) reports provider status and fallback availability
- Parse Gemini output with the same validation pipeline; if parsing fails, surface a friendly text widget fallback
- Track fallback metrics (`ai.fallback.triggered`, `ai.fallback.success`, `ai.fallback.failed`) to monitor provider health

## Testing Checklist

- **Unit** – Mock Perplexity/Gemini clients to assert prompt construction and fallback sequences.
- **Validation** – Provide sample payloads per widget type to ensure Zod schemas remain in sync with `.kiro/steering/widgets-playbook.md`.
- **Streaming** – Exercise test harnesses that assert chunk ordering and completion callbacks.
- **Rate Limits** – Verify limit exhaustion returns 429 with expected headers and metrics.

## Maintenance Checklist

- 🔄 Keep Perplexity/Gemini system prompts aligned with `.kiro/specs/perplexigrid-migration/design.md` whenever widget taxonomy or data contracts evolve.
- 🧪 Expand Vitest/Playwright coverage for streaming flows, validation failures, and fallback transitions (see `.kiro/specs/perplexigrid-migration/tasks.md` active items).
- 📊 Monitor `ai.request.*`, `ai.fallback.*`, and `ai.stream.*` metrics to catch provider regressions early; update runbooks when thresholds change.
- 🧹 Invalidate AI caches via `AIResponseCache.invalidateOnWidgetChange` / `invalidateOnDataSourceChange` whenever widgets or sources mutate outside the streaming pipeline.

## Dependencies & Cross-references

- `.kiro/steering/api-standards.md` – Response helpers and structured error requirements.
- `.kiro/steering/widgets-playbook.md` – Widget schemas, data normalization, and rendering constraints.
- `.kiro/specs/perplexigrid-migration/requirements.md` – Requirements 2.x (AI integration) and associated acceptance criteria.
- `perplexigrid/server/supabase/functions/_shared/perplexityService.ts` – Legacy reference for prompts and behavior parity.
- `data-ai/lib/ai/README.md` – Detailed implementation documentation and usage examples.
