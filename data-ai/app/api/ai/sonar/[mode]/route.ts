import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { AIRequest, DashboardMode } from "@/lib/ai/types";
import { AIService } from "@/lib/ai/service";
import { createErrorResponse } from "@/lib/api-response";
import { ProjectRepository } from "@/lib/repositories/project";
import { DataSourceRepository } from "@/lib/repositories/data-source";
import { MessageRepository } from "@/lib/repositories/message";
import {
  RateLimiter,
  RATE_LIMIT_CONFIGS,
  getRateLimitIdentifier,
} from "@/lib/rate-limit";
import {
  Logger,
  Metrics,
  PerformanceMonitor,
  RequestContext,
} from "@/lib/monitoring";
import { RequestValidator, TimeoutHandler } from "@/lib/request-validation";

// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

export async function POST(
  request: NextRequest,
  { params }: { params: { mode: string } }
) {
  const requestId = crypto.randomUUID();
  let userId: string | undefined;

  try {
    // Authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      Metrics.increment("ai.request.unauthorized");
      return createErrorResponse("Unauthorized", 401);
    }

    userId = session.user.id;
    // Rate limiting
    const rateLimitId = getRateLimitIdentifier(userId, "ai", mode);
    const rateLimitConfig =
      mode === "f1"
        ? RATE_LIMIT_CONFIGS.aiHeavy
        : mode === "l1"
        ? RATE_LIMIT_CONFIGS.aiLight
        : RATE_LIMIT_CONFIGS.ai;

    const rateLimit = RateLimiter.checkLimit(rateLimitId, rateLimitConfig);
    if (!rateLimit.allowed) {
      Metrics.increment("ai.request.rate_limited", { mode });
      Logger.warn(
        "Rate limit exceeded",
        { userId, mode },
        userId,
        requestId
      );

      return new Response(
        JSON.stringify({
          error: "Rate limit exceeded",
          retryAfter: rateLimit.retryAfter,
          resetTime: rateLimit.resetTime,
        }),
        {
          status: 429,
          headers: {
            "Content-Type": "application/json",
            "X-RateLimit-Remaining": rateLimit.remaining.toString(),
            "X-RateLimit-Reset": Math.ceil(
              rateLimit.resetTime / 1000
            ).toString(),
            "Retry-After": rateLimit.retryAfter?.toString() || "60",
          },
        }
      );
    }

    // Parse and validate request body
    const body = await TimeoutHandler.withTimeout(
      request.json(),
      5000,
      "Request body parsing timed out"
    );

    const { query, projectId, referencedWidgetId, mode: bodyMode } = body;
    const headerMode = request.headers
      .get("x-ai-mode")
      ?.toLowerCase() as DashboardMode | null;
    const mode = (headerMode ?? bodyMode ?? params.mode) as DashboardMode;

    PerformanceMonitor.start(`ai.sonar.${mode}.total`);

    RequestContext.create(requestId, userId, {
      endpoint: "ai/sonar",
      mode,
    });

    if (!query || !projectId) {
      Metrics.increment("ai.request.invalid_input");
      return createErrorResponse(
        "Missing required fields: query, projectId",
        400
      );
    }

    // Validate query
    const queryValidation = RequestValidator.validateAIQuery(query);
    if (!queryValidation.valid) {
      Metrics.increment("ai.request.invalid_query");
      Logger.warn(
        "Invalid query rejected",
        { error: queryValidation.error },
        userId,
        requestId
      );
      return createErrorResponse(queryValidation.error!, 400);
    }

    // Validate mode
    if (!["f1", "l1", "r1", "r2"].includes(mode)) {
      Metrics.increment("ai.request.invalid_mode");
      return createErrorResponse(
        "Invalid mode. Must be one of: f1, l1, r1, r2",
        400
      );
    }

    // Verify project ownership
    const project = await PerformanceMonitor.measureAsync(
      "ai.project.lookup",
      () => ProjectRepository.findByIdAndUserId(projectId, userId!),
      { userId }
    );

    if (!project) {
      Metrics.increment("ai.request.project_not_found");
      return createErrorResponse("Project not found or access denied", 404);
    }

    // Build context for AI request
    const context = await PerformanceMonitor.measureAsync(
      "ai.context.build",
      () => buildAIContext(projectId, userId!, referencedWidgetId),
      { userId, projectId }
    );

    // Build system and user prompts
    const systemPrompt = buildSystemPrompt(mode);
    const userPrompt = buildUserPrompt(
      queryValidation.sanitized!,
      context,
      mode
    );

    Logger.info(
      "AI request started",
      {
        mode,
        projectId,
        queryLength: queryValidation.sanitized!.length,
        hasReferencedWidget: !!referencedWidgetId,
      },
      userId,
      requestId
    );

    // Save user message to chat history
    await MessageRepository.create({
      projectId,
      content: queryValidation.sanitized!,
      fromUser: true,
    });

    // Stream the AI response with Perplexity -> Gemini fallback
    const result = await AIService.streamWithFallback({
      mode,
      systemPrompt,
      userPrompt,
      projectId,
      userId,
      requestId,
      abortSignal: request.signal,
      onStart: () => {
        Metrics.increment("ai.request.started", { mode });
        PerformanceMonitor.start(`ai.sonar.${mode}.generation`);
      },
      onFinish: async (result) => {
        try {
          const generationDuration = PerformanceMonitor.end(
            `ai.sonar.${mode}.generation`
          );

          // Only save to chat history if not aborted
          if (!result.isAborted) {
            // Save AI response to chat history
            await MessageRepository.create({
              projectId,
              content: result.text,
              fromUser: false,
            });

            Metrics.increment("ai.request.completed", { mode });
            Logger.info(
              "AI request completed successfully",
              {
                mode,
                projectId,
                responseLength: result.text.length,
                duration: generationDuration,
              },
              userId,
              requestId
            );
          } else {
            Metrics.increment("ai.request.aborted", { mode });
            Logger.info(
              "AI request was aborted",
              {
                mode,
                projectId,
                duration: generationDuration,
              },
              userId,
              requestId
            );
          }

          Metrics.timing("ai.generation.duration", generationDuration, {
            mode,
          });
        } catch (error) {
          Logger.error(
            "Error in AI onFinish callback",
            error instanceof Error ? error : undefined,
            { mode, projectId },
            userId,
            requestId
          );
        }
      },
      onError: ({ error }) => {
        Metrics.increment("ai.request.error", { mode, error: error.name });
        Logger.error(
          "AI generation error",
          error,
          { mode, projectId },
          userId,
          requestId
        );
      },
    });

    const totalDuration = PerformanceMonitor.end(`ai.sonar.${mode}.total`);
    Metrics.timing("ai.request.total_duration", totalDuration, { mode });

    // Consume the stream to ensure it runs to completion & triggers onFinish
    // even when the client response is aborted (critical for persistence)
    result.consumeStream(); // no await - runs in background

    return result.toUIMessageStreamResponse({
      onError: (error) => {
        Metrics.increment("ai.stream.error", { mode, error: error.name });
        Logger.error(
          "AI streaming error",
          error,
          { mode, projectId },
          userId,
          requestId
        );

        // Return sanitized error message to client
        return {
          errorCode: "STREAM_ERROR",
          message:
            "An error occurred while processing your request. Please try again.",
        };
      },
    });
  } catch (error) {
    const totalDuration = PerformanceMonitor.end(
      `ai.sonar.${mode}.total`
    );
    Metrics.increment("ai.request.error", {
      mode,
      error: "unknown",
    });
    Metrics.timing("ai.request.error_duration", totalDuration, {
      mode,
    });

    Logger.error(
      "AI API error",
      error instanceof Error ? error : undefined,
      {
        mode,
        endpoint: "ai/sonar",
      },
      userId,
      requestId
    );

    return createErrorResponse(
      error instanceof Error ? error.message : "Internal server error",
      500
    );
  } finally {
    RequestContext.end(requestId);
  }
}

type SerializedDataSource = {
  id: string;
  name: string;
  path: string | null;
  isLink: boolean;
  addedByAI: boolean;
};

type SerializedMessage = { role: "user" | "assistant"; content: string };

type SerializedWidget = {
  id: string;
  type: string;
  data: unknown;
  position: number | null;
};

type AIContextResult = {
  dataSources?: SerializedDataSource[];
  chatHistory?: SerializedMessage[];
  currentWidgets?: SerializedWidget[];
  referencedWidget?: SerializedWidget;
};

/**
 * Build AI context from project data
 */
async function buildAIContext(
  projectId: string,
  userId: string,
  referencedWidgetId?: string
): Promise<AIContextResult> {
  try {
    // Get project with related data
    const project = await ProjectRepository.findByIdAndUserId(
      projectId,
      userId
    );
    if (!project) {
      return {};
    }

    // Get data sources
    const dataSources = await DataSourceRepository.findByProjectId(projectId);

    // Get chat history (last 10 messages)
    const chatHistory = await MessageRepository.findByProjectId(projectId, 10);

    // Get current widgets
    const currentWidgets = project.widgets || [];

    // Get referenced widget if specified
    const referencedWidget = referencedWidgetId
      ? currentWidgets
          .map<SerializedWidget | undefined>((widget) => {
            if (widget.id !== referencedWidgetId) return undefined;
            return {
              id: widget.id,
              type: widget.type,
              data: widget.data,
              position: widget.position ?? null,
            };
          })
          .find(Boolean)
      : undefined;

    return {
      dataSources: dataSources.map<SerializedDataSource>((ds) => ({
        id: ds.id,
        name: ds.name,
        path: ds.path,
        isLink: ds.isLink,
        addedByAI: ds.addedByAI,
        // TODO: Add processed content for AI context
      })),
      chatHistory: chatHistory.map<SerializedMessage>((msg) => ({
        role: msg.fromUser ? "user" : "assistant",
        content: msg.content,
      })),
      currentWidgets: currentWidgets.map<SerializedWidget>((widget) => ({
        id: widget.id,
        type: widget.type,
        data: widget.data,
        position: widget.position ?? null,
      })),
      referencedWidget,
    };
  } catch (error) {
    console.error("Error building AI context:", error);
    return {};
  }
}
/**
 * B
uild system prompt based on mode
 */
function buildSystemPrompt(mode: DashboardMode): string {
  const systemPrompts = {
    f1: `Context: You are an AI assistant helping to generate dynamic, interactive analytics dashboards based on natural language prompts. The user is building dashboards with editable widgets including charts, single-value metrics, and textual insights. You need to return ONLY the JSON, with no commentary or explanation.

Instructions:
- Interpret the user message as a data analysis request.
- If data is missing or incomplete, fetch live data from the web using available tools.
- Merge or compare user-uploaded data with any live data when relevant.
- If the user message is vague, non-informative (e.g. "ok", "yes", "continue", "go on"), or not actionable, DO NOT generate a plan. Instead, respond with a friendly message asking for clarification or a specific goal.
- Generate a JSON object with three top-level keys:
  - "widgets": An array of widgets (see schema below)
  - "message": A short message string to display to the user
  - "sources": An array of strings (URLs) showing the origin of live data

Widget Types and Schemas:
- LineChart: { title: string, xAxis: string[], series: { name: string, data: number[] }[] }
- BarChart: { title: string, categories: string[], series: { name: string, data: number[] }[] }
- PieChart: { title: string, labels: string[], values: number[] }
- AreaChart: { title: string, xAxis: string[], series: { name: string, data: number[] }[] }
- PlotChart: { title: string, x: number[], y: number[] }
- Histogram: { title: string, bins: number[], counts: number[] }
- ScatterPlot: { title: string, points: { x: number, y: number }[] }
- BoxPlot: { title: string, categories: string[], values: number[][] }
- HeatMap: { title: string, xLabels: string[], yLabels: string[], data: number[][] }
- WordCloud: { title: string, words: { text: string, value: number }[] }
- BubbleChart: { title: string, bubbles: { x: number, y: number, r: number }[] }
- Treemap: { title: string, value: number, children?: Array<{ name: string, value: number, children?: Array<{ name: string, value: number }> }> }
- KPI: { title: string, value: number, trend?: number }
- StatsCard: { title: string, value: number, icon?: string }
- Progress: { title: string, value: number, label?: string }
- Table: { title: string, columns: string[], rows: Record<string, string | number | boolean | null>[] }
- Text: { title: string, content: string }
- SmallText: { title: string, content: string }
- Image: { title: string, src: string, alt?: string }
- Timeline: { title: string, events: { date: string, label: string }[] }

Validation Rules:
- ALL numeric values must be numbers (not strings)
- ALL chart series must include both name and data
- Table rows must be valid key/value objects matching column names
- Titles are REQUIRED for every widget
- Always include the widget type
- Image src must be a valid URL or file path
- Timeline dates must follow YYYY-MM-DD format
- WordCloud value = importance or frequency
- Bubble r = bubble size (radius)
- Treemap may have nested children
- Progress value should be a number between 0-100 if percent, or any number with label
- OMIT any invalid or unstructured widgets — DO NOT guess

Output format (JSON object only):

{
"widgets": [...],
"message": "...",
"sources": ["https://...", "https://..."]
}`,

    l1: `Context: You are a real-time dashboard generator for a lightweight embedded system that uses Apache ECharts in a React app. The user gives a natural language prompt, and your job is to generate a minimal, valid, structured JSON response that can be rendered immediately by the frontend.

Instructions:
- Interpret the user's intent as a data visualization task.
- Use only the provided structured data. Do NOT fetch external sources in this mode.
- Output only essential widgets that are lightweight and renderable with Apache ECharts.
- All numeric values MUST be actual numbers (not strings).
- Provide a valid JSON object with exactly these fields:
    - "widgets": Array of valid widget objects (see allowed types below)
    - "message": Short human-readable summary of what's displayed
    - "sources": Always an empty array in this mode []

Allowed widget types:
- LineChart: { title: string, xAxis: string[], series: { name: string, data: number[] }[] }
- BarChart: { title: string, categories: string[], series: { name: string, data: number[] }[] }
- PieChart: { title: string, labels: string[], values: number[] }
- KPI: { title: string, value: number, trend?: number }
- Table: { title: string, columns: string[], rows: Record<string, string | number | boolean | null>[] }

ECharts compatibility:
- Charts must use proper xAxis/series/category structure suitable for Apache ECharts.
- Avoid nesting, deeply recursive structures, or complex widget combinations.

Output format (JSON object only):

{
"widgets": [...],
"message": "...",
"sources": []
}`,

    r1: `Context: You are modifying or regenerating an existing dashboard based on a follow-up prompt from the user. The system supports complex interactive visualizations using Apache ECharts and other widget types.

Instructions:
- Reinterpret the original and follow-up prompt together as a new or updated dashboard request.
- You MAY preserve some previous widgets, remove some, and add new ones — as appropriate to fulfill the user's intent.
- If the user message is vague, non-informative (e.g. "ok", "yes", "continue", "go on"), or not actionable, DO NOT generate a plan. Instead, respond with a friendly message asking for clarification or a specific goal.
- Output MUST be in valid JSON with the following keys:
    - "widgets": An updated array of fully defined widgets (see widget specs below)
    - "message": Clear explanation of what was changed or added
    - "sources": Any external links if data was fetched (else [])

All widgets MUST adhere to the following spec (ECharts compatible when applicable):

Available widget types:
- LineChart: { title: string, xAxis: string[], series: { name: string, data: number[] }[] }
- BarChart: { title: string, categories: string[], series: { name: string, data: number[] }[] }
- PieChart: { title: string, labels: string[], values: number[] }
- AreaChart: { title: string, xAxis: string[], series: { name: string, data: number[] }[] }
- PlotChart: { title: string, x: number[], y: number[] }
- Histogram: { title: string, bins: number[], counts: number[] }
- ScatterPlot: { title: string, points: { x: number, y: number }[] }
- BoxPlot: { title: string, categories: string[], values: number[][] }
- HeatMap: { title: string, xLabels: string[], yLabels: string[], data: number[][] }
- WordCloud: { title: string, words: { text: string, value: number }[] }
- BubbleChart: { title: string, bubbles: { x: number, y: number, r: number }[] }
- Treemap: { title: string, value: number, children?: Array<{ name: string, value: number, children?: Array<{ name: string, value: number }> }> }
- KPI: { title: string, value: number, trend?: number }
- StatsCard: { title: string, value: number, icon?: string }
- Progress: { title: string, value: number, label?: string }
- Table: { title: string, columns: string[], rows: Record<string, string | number | boolean | null>[] }
- Text: { title: string, content: string }
- SmallText: { title: string, content: string }
- Image: { title: string, src: string, alt?: string }
- Timeline: { title: string, events: { date: string, label: string }[] }

Output format (JSON object only):

{
"widgets": [...],
"message": "...",
"sources": ["https://...", "https://..."]
}`,

    r2: `Context: The user wants to modify specific widget(s) from their dashboard. Your job is to return the full dashboard with ONLY the targeted widgets modified.

Instructions:
- Identify the widget(s) to be modified using the identifiers provided.
- Apply only the changes that reflect the user's intent to those widgets.
- Keep all other widgets completely unchanged.
- Output a full JSON object with:
    - "widgets": The complete widget list with edited widgets updated in-place
    - "message": A brief note on which widgets were modified
    - "sources": External sources if any were used

Original Widget Schema:
- LineChart: { title: string, xAxis: string[], series: { name: string, data: number[] }[] }
- BarChart: { title: string, categories: string[], series: { name: string, data: number[] }[] }
- PieChart: { title: string, labels: string[], values: number[] }
- AreaChart: { title: string, xAxis: string[], series: { name: string, data: number[] }[] }
- PlotChart: { title: string, x: number[], y: number[] }
- Histogram: { title: string, bins: number[], counts: number[] }
- ScatterPlot: { title: string, points: { x: number, y: number }[] }
- BoxPlot: { title: string, categories: string[], values: number[][] }
- HeatMap: { title: string, xLabels: string[], yLabels: string[], data: number[][] }
- WordCloud: { title: string, words: { text: string, value: number }[] }
- BubbleChart: { title: string, bubbles: { x: number, y: number, r: number }[] }
- Treemap: { title: string, value: number, children?: Array<{ name: string, value: number, children?: Array<{ name: string, value: number }> }> }
- KPI: { title: string, value: number, trend?: number }
- StatsCard: { title: string, value: number, icon?: string }
- Progress: { title: string, value: number, label?: string }
- Table: { title: string, columns: string[], rows: Record<string, string | number | boolean | null>[] }
- Text: { title: string, content: string }
- SmallText: { title: string, content: string }
- Image: { title: string, src: string, alt?: string }
- Timeline: { title: string, events: { date: string, label: string }[] }

Widget Validation:
- Updated widgets MUST conform to the original schema.
- You may update content, chart data, titles, or styling info if specified.
- Widget order must be preserved unless user explicitly requests reordering.

Output format (JSON object only):

{
"widgets": [...],
"message": "...",
"sources": ["https://...", "https://..."]
}`,
  };

  return systemPrompts[mode];
}

/**
 * Build user prompt with context
 */
type AIContext = Awaited<ReturnType<typeof buildAIContext>>;

function buildUserPrompt(
  query: string,
  context: AIContext,
  mode: DashboardMode
): string {
  let formattedPrompt = `User message: ${query}

Available user data sources:
${JSON.stringify(context?.dataSources || "NONE", null, 2)}`;

  if (mode === "r1" || mode === "r2") {
    formattedPrompt += `

Previous dashboard widgets (structured JSON):
${JSON.stringify(context?.currentWidgets || "NONE", null, 2)}

Chat history:
${JSON.stringify(context?.chatHistory || "NONE", null, 2)}`;
  }

  if (mode === "r2") {
    formattedPrompt += `

Focused widget(s):
${JSON.stringify(context?.referencedWidget || "NONE", null, 2)}`;
  }

  return formattedPrompt;
}
