# AI Service with Fallback

This directory contains the AI integration system with automatic fallback from Perplexity Sonar to Vertex AI Gemini.

## Architecture

The AI system implements a resilient fallback pattern:

1. **Primary Provider**: Perplexity Sonar Pro (`sonar-pro` model)
2. **Fallback Provider**: Vertex AI Gemini (`gemini-2.0-flash-exp` model)

## How Fallback Works

When a user makes an AI request:

1. The system first attempts to use Perplexity Sonar
2. If Perplexity fails (network error, rate limit, API error), the system automatically falls back to Gemini
3. If both providers fail, the system returns an error with details from both attempts

## Key Components

### AI Validation System (`validation.ts`)

Comprehensive Zod-based validation system for all AI responses and widget data:

- **22 Widget Types**: Complete validation schemas for all supported widget types
  - **Chart widgets (12)**: LineChart, BarChart, PieChart, AreaChart, PlotChart, Histogram, ScatterPlot, BoxPlot, HeatMap, WordCloud, BubbleChart, Treemap
  - **Metric widgets (4)**: KPI, StatsCard, Progress, Gauge
  - **Display widgets (6)**: Table, Text, SmallText, Image, Timeline, Map
- **Type Safety**: Full TypeScript inference with discriminated unions
- **Error Recovery**: Detailed validation error messages for debugging
- **Export Utilities**: `WidgetSchemas` object for programmatic access to individual schemas

```typescript
import {
  AIResponseSchema,
  WidgetDataSchema,
  WidgetSchemas,
} from "@/lib/ai/validation";

// Validate complete AI response
const validatedResponse = AIResponseSchema.parse(aiResponse);

// Validate individual widget
const validatedWidget = WidgetDataSchema.parse(widgetData);

// Access specific widget schema
const lineChartSchema = WidgetSchemas.LineChart;
```

### AIService (`service.ts`)

The main service class that handles the fallback logic:

- `streamWithFallback()`: Main method that attempts Perplexity first, then Gemini with comprehensive error handling and metrics
- `testProviders()`: Health check method that tests both providers with connection validation

The service implements the complete fallback pattern required by Task 3.2/3.3, providing automatic resilience when Perplexity is unavailable.

### AIResponseHandler (`response-handler.ts`)

Handles AI response validation, processing, and persistence:

- `processAndPersist()`: Validates AI responses using `AIResponseProcessor` and persists widgets/data sources to database
- Comprehensive error handling with partial recovery for malformed responses
- Automatic JSON parsing with markdown code block cleanup
- Widget persistence with position management via `WidgetRepository`
- Data source persistence with duplicate detection via `DataSourceRepository`
- Structured logging and metrics for monitoring AI response processing
- Fallback response generation for failed AI processing scenarios

This component addresses the validation and persistence gaps identified in Task 3.4, ensuring that AI responses are properly validated and persisted before reaching the client.

### API Routes

- `/api/ai/sonar/[mode]`: Main AI endpoint with automatic Perplexity → Gemini fallback (uses `AIService.streamWithFallback`)
- `/api/ai/gemini`: Direct Gemini endpoint (for testing/debugging)
- `/api/ai/health`: Health check endpoint that reports provider status and fallback availability

All routes implement proper streaming with Vercel AI SDK using `streamText()` and `toUIMessageStreamResponse()`.

### Monitoring

The fallback system includes comprehensive monitoring and observability:

- `ai.provider.attempt`: Tracks attempts to each provider
- `ai.provider.started`: Tracks successful stream starts
- `ai.provider.completed`: Tracks successful completions
- `ai.provider.error`: Tracks provider-specific errors with error type classification
- `ai.fallback.triggered`: Tracks when fallback is activated (Perplexity → Gemini)
- `ai.fallback.success`: Tracks successful fallbacks
- `ai.fallback.failed`: Tracks failed fallbacks (both providers failed)

All metrics include mode-specific labels (f1, l1, r1, r2) for detailed analysis.

## Environment Variables

Required environment variables:

```bash
# Perplexity API
PERPLEXITY_API_KEY=your_perplexity_api_key

# Google Cloud (for Vertex AI)
GOOGLE_CLOUD_PROJECT_ID=your_project_id
GOOGLE_CLOUD_LOCATION=us-central1
GOOGLE_APPLICATION_CREDENTIALS=path/to/service-account.json
```

## Health Monitoring

The health endpoint (`/api/ai/health`) returns:

```json
{
  "status": "healthy" | "degraded" | "unhealthy",
  "providers": {
    "perplexity": true | false,
    "gemini": true | false
  },
  "fallbackAvailable": true | false,
  "timestamp": "2025-01-01T00:00:00.000Z"
}
```

- **healthy**: Both providers working
- **degraded**: One provider working (fallback available)
- **unhealthy**: No providers working

## Usage Example

### Streaming with Fallback and Response Processing

```typescript
import { AIService } from "@/lib/ai/service";
import { AIResponseHandler } from "@/lib/ai/response-handler";

const result = await AIService.streamWithFallback({
  mode: "f1",
  systemPrompt: "You are a helpful assistant...",
  userPrompt: "Create a dashboard...",
  projectId: "project-123",
  userId: "user-456",
  requestId: "req-789",
  onStart: () => console.log("Stream started"),
  onFinish: async (result) => {
    // Process and persist the AI response
    const validatedResponse = await AIResponseHandler.processAndPersist(
      result.text,
      {
        projectId: "project-123",
        userId: "user-456",
        requestId: "req-789",
        mode: "f1",
      }
    );

    if (validatedResponse) {
      console.log("Widgets created:", validatedResponse.widgets.length);
      console.log("Sources added:", validatedResponse.sources.length);
    }
  },
  onError: ({ error }) => console.error("Error:", error),
});
```

### Direct Response Processing

```typescript
import { AIResponseHandler } from "@/lib/ai/response-handler";

// Process a raw AI response
const validatedResponse = await AIResponseHandler.processAndPersist(
  rawAIResponse,
  {
    projectId: "project-123",
    userId: "user-456",
    requestId: "req-789",
    mode: "f1",
  }
);

// Create fallback response on error
const fallbackResponse = AIResponseHandler.createFallbackResponse(
  "AI processing failed",
  "f1",
  "project-123",
  "user-456",
  "req-789"
);
```

## Error Handling

The system provides detailed error information when both providers fail:

```
Both AI providers failed. Perplexity: [specific error]. Gemini: [specific error]
```

This helps with debugging and monitoring provider-specific issues.
