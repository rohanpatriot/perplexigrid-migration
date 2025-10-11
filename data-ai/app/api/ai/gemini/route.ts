import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { streamText } from 'ai';
import { vertex } from '@ai-sdk/google-vertex';
import { authOptions } from '@/lib/auth';
import { DashboardMode } from '@/lib/ai/types';
import { createErrorResponse } from '@/lib/api-response';
import { ProjectRepository } from '@/lib/repositories/project';
import { DataSourceRepository } from '@/lib/repositories/data-source';
import { MessageRepository } from '@/lib/repositories/message';

// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    const body = await request.json();
    const { query, projectId, mode = 'f1', referencedWidgetId } = body;

    if (!query || !projectId) {
      return createErrorResponse('Missing required fields: query, projectId', 400);
    }

    // Validate mode
    const dashboardMode = mode as DashboardMode;
    if (!['f1', 'l1', 'r1', 'r2'].includes(dashboardMode)) {
      return createErrorResponse('Invalid mode. Must be one of: f1, l1, r1, r2', 400);
    }

    // Verify project ownership
    const project = await ProjectRepository.findByIdAndUserId(projectId, session.user.id);
    if (!project) {
      return createErrorResponse('Project not found or access denied', 404);
    }

    // Build context for AI request
    const context = await buildAIContext(projectId, session.user.id, referencedWidgetId);

    // Build system and user prompts
    const systemPrompt = buildSystemPrompt(dashboardMode);
    const userPrompt = buildUserPrompt(query, context, dashboardMode);

    // Save user message to chat history
    await MessageRepository.create({
      projectId,
      content: query,
      fromUser: true,
    });

    // Stream the AI response using Vertex AI Gemini
    const result = streamText({
      model: vertex('gemini-2.0-flash-exp'),
      system: systemPrompt,
      messages: [
        { role: 'user', content: userPrompt }
      ],
      abortSignal: request.signal,
      onFinish: async (result) => {
        // Save AI response to chat history
        await MessageRepository.create({
          projectId,
          content: result.text,
          fromUser: false,
        });
      },
    });

    return result.toUIMessageStreamResponse();
  } catch (error) {
    console.error('Gemini API error:', error);
    
    return createErrorResponse(
      error instanceof Error ? error.message : 'Internal server error',
      500
    );
  }
}

/**
 * Build AI context from project data
 */
async function buildAIContext(projectId: string, userId: string, referencedWidgetId?: string) {
  try {
    // Get project with related data
    const project = await ProjectRepository.findByIdAndUserId(projectId, userId);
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
    let referencedWidget;
    if (referencedWidgetId) {
      referencedWidget = currentWidgets.find(w => w.id === referencedWidgetId);
    }

    return {
      dataSources: dataSources.map(ds => ({
        id: ds.id,
        name: ds.name,
        path: ds.path,
        isLink: ds.isLink,
        addedByAI: ds.addedByAI,
      })),
      chatHistory: chatHistory.map(msg => ({
        role: msg.fromUser ? 'user' : 'assistant',
        content: msg.content,
      })),
      currentWidgets: currentWidgets.map(widget => ({
        id: widget.id,
        type: widget.type,
        data: widget.data,
        position: widget.position,
      })),
      referencedWidget,
    };
  } catch (error) {
    console.error('Error building AI context:', error);
    return {};
  }
}

/**
 * Build system prompt based on mode (same as Sonar route)
 */
function buildSystemPrompt(mode: DashboardMode): string {
  const systemPrompts = {
    f1: `Context: You are an AI assistant helping to generate dynamic, interactive analytics dashboards based on natural language prompts. The user is building dashboards with editable widgets including charts, single-value metrics, and textual insights. You need to return ONLY the JSON, with no commentary or explanation.

Instructions:
- Interpret the user message as a data analysis request.
- Generate a JSON object with three top-level keys:
  - "widgets": An array of widgets (see schema below)
  - "message": A short message string to display to the user
  - "sources": An array of strings (URLs) showing the origin of live data

Widget Types and Schemas:
- LineChart: { title: string, xAxis: string[], series: { name: string, data: number[] }[] }
- BarChart: { title: string, categories: string[], series: { name: string, data: number[] }[] }
- PieChart: { title: string, labels: string[], values: number[] }
- KPI: { title: string, value: number, trend?: number }
- Table: { title: string, columns: string[], rows: Record<string, string | number | boolean | null>[] }
- Text: { title: string, content: string }

Output format (JSON object only):

{
"widgets": [...],
"message": "...",
"sources": []
}`,

    l1: `Context: You are a real-time dashboard generator for a lightweight embedded system. Generate minimal, valid JSON responses.

Instructions:
- Use only the provided structured data. Do NOT fetch external sources.
- Output only essential widgets.
- All numeric values MUST be actual numbers (not strings).

Allowed widget types:
- LineChart: { title: string, xAxis: string[], series: { name: string, data: number[] }[] }
- BarChart: { title: string, categories: string[], series: { name: string, data: number[] }[] }
- PieChart: { title: string, labels: string[], values: number[] }
- KPI: { title: string, value: number, trend?: number }
- Table: { title: string, columns: string[], rows: Record<string, string | number | boolean | null>[] }

Output format (JSON object only):

{
"widgets": [...],
"message": "...",
"sources": []
}`,

    r1: `Context: You are modifying an existing dashboard based on a follow-up prompt.

Instructions:
- Update the dashboard based on the user's request.
- You MAY preserve, remove, or add widgets as appropriate.
- Output MUST be valid JSON.

Output format (JSON object only):

{
"widgets": [...],
"message": "...",
"sources": []
}`,

    r2: `Context: Modify specific widget(s) from the dashboard.

Instructions:
- Apply changes only to the targeted widgets.
- Keep all other widgets unchanged.
- Output the complete widget list with modifications.

Output format (JSON object only):

{
"widgets": [...],
"message": "...",
"sources": []
}`,
  };

  return systemPrompts[mode];
}

/**
 * Build user prompt with context (same as Sonar route)
 */
function buildUserPrompt(query: string, context: any, mode: DashboardMode): string {
  let formattedPrompt = `User message: ${query}

Available user data sources:
${JSON.stringify(context?.dataSources || 'NONE', null, 2)}`;

  if (mode === 'r1' || mode === 'r2') {
    formattedPrompt += `

Previous dashboard widgets (structured JSON):
${JSON.stringify(context?.currentWidgets || 'NONE', null, 2)}

Chat history:
${JSON.stringify(context?.chatHistory || 'NONE', null, 2)}`;
  }

  if (mode === 'r2') {
    formattedPrompt += `

Focused widget(s):
${JSON.stringify(context?.referencedWidget || 'NONE', null, 2)}`;
  }

  return formattedPrompt;
}