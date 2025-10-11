- [x] **RESOLVED – Task 3.1 Perplexity service implementation complete**

  - **COMPLETED**: PerplexityService fully implemented with comprehensive system prompts and error handling
    - All four AI modes (f1, l1, r1, r2) properly defined with detailed prompt templates
    - System prompts include complete widget schema definitions for 17+ widget types (LineChart, BarChart, PieChart, AreaChart, PlotChart, Histogram, ScatterPlot, BoxPlot, HeatMap, WordCloud, BubbleChart, Treemap, KPI, StatsCard, Progress, Table, Text, SmallText, Image, Timeline)
    - Proper template variable substitution for user messages, data sources, chat history, and focused widgets
    - Service compiles successfully and can be imported by health/test routes
    - Non-streaming service implementation ready for fallback scenarios
    - Comprehensive error handling with APIError integration and proper status codes
    - Response parsing with JSON validation, cleanup, and structured error messages
    - API key validation and environment configuration checks
  - _Requirements: 2.1, 2.2, 2.3, 2.4_

- [ ] **Blocking – Task 3.2/3.3 No Gemini fallback wired into the live API**

  - Tasks call for "Add fallback logic between Perplexity and Gemini" and explicit Gemini routes (`.kiro/specs/perplexigrid-migration/tasks.md:113-123`), yet the streaming endpoint `app/api/ai/sonar/[mode]/route.ts` only ever calls `perplexity('sonar-pro')`. When Perplexity fails, the request propagates the error and never attempts Gemini, so Requirement 2.6 ("graceful fallback") is unmet (`.kiro/specs/perplexigrid-migration/requirements.md:31-32`). Legacy handled resiliency by retrying the edge function and guarding the UI; the rebuild should invoke `GeminiService` (or `/api/ai/gemini`) when Sonar fails. Please integrate the fallback path into the streaming handler (or a shared service the handler uses) so users still get dashboards when Perplexity is unavailable.

- [ ] **Blocking – Task 3.4 AI responses aren't validated or persisted, breaking parity**

  - Requirement 2.5 demands schema validation before rendering (`.kiro/specs/perplexigrid-migration/requirements.md:31`), but the streaming pipeline simply forwards raw text: `app/api/ai/sonar/[mode]/route.ts:141-185` streams the model output without running it through `AIResponseProcessor`, and `hooks/use-messages.ts:24-104` never parses the response or persists widgets/data sources. By contrast, the legacy hook saves widgets/data sources immediately after parsing (`perplexigrid/client/src/app/dashboard/hooks/useMessages.ts:120-220`). As a result, the Next.js dashboard never updates with AI-generated widgets, and invalid JSON can reach the client unchecked. Please wire the stream (or its completion callback) through the `AIResponseProcessor` and persist the validated widgets/sources before refreshing the dashboard, preserving the original behaviour.

- [ ] **CRITICAL – Task 3.4 Widget validation gap: 6 of 17+ widget types covered**

  - **STATUS**: Perplexity prompts define 17+ widget types but validation only covers 6
    - **Prompts include**: LineChart, BarChart, PieChart, AreaChart, PlotChart, Histogram, ScatterPlot, BoxPlot, HeatMap, WordCloud, BubbleChart, Treemap, KPI, StatsCard, Progress, Table, Text, SmallText, Image, Timeline
    - **Validation covers**: LineChart, BarChart, PieChart, KPI, Table, Text (in `data-ai/lib/ai/validation.ts`)
    - **Missing schemas**: AreaChart, PlotChart, Histogram, ScatterPlot, BoxPlot, HeatMap, WordCloud, BubbleChart, Treemap, StatsCard, Progress, SmallText, Image, Timeline
  - **Impact**: AI can generate widgets that fail validation, breaking the dashboard update pipeline
  - **Required**: Expand `WidgetSchemas` and `WidgetDataSchema` discriminated union to cover all 17+ widget types
  - _Requirements: 3.1, 2.5_

- [ ] **Major – streamText error handler ignores the actual exception**
  - The Vercel AI SDK docs show `onError` receiving an object (`{ error }`) rather than the error itself (Context7 `/vercel/ai`, _Handle streamText Errors with onError Callback_). In `app/api/ai/sonar/[mode]/route.ts:176-178` the handler is declared as `(error) => …`, so metrics/logs record `undefined` names and the real exception isn't propagated. Please destructure the callback (`onError: ({ error }) => { … }`) so monitoring captures the real failure.
