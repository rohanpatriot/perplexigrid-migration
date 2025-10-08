import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { streamText } from 'ai';
import { authOptions } from '@/lib/auth';
import { AIService } from '@/lib/ai/service';
import { AIRequest, DashboardMode } from '@/lib/ai/types';
import { createErrorResponse } from '@/lib/api-response';
import { ProjectRepository } from '@/lib/repositories/project';
import { DataSourceRepository } from '@/lib/repositories/data-source';
import { MessageRepository } from '@/lib/repositories/message';

// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

export async function POST(
  request: NextRequest,
  { params }: { params: { mode: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    const body = await request.json();
    const { query, projectId, referencedWidgetId } = body;

    if (!query || !projectId) {
      return createErrorResponse('Missing required fields: query, projectId', 400);
    }

    // Validate mode
    const mode = params.mode as DashboardMode;
    if (!['f1', 'l1', 'r1', 'r2'].includes(mode)) {
      return createErrorResponse('Invalid mode. Must be one of: f1, l1, r1, r2', 400);
    }

    // Verify project ownership
    const project = await ProjectRepository.findByIdAndUserId(projectId, session.user.id);
    if (!project) {
      return createErrorResponse('Project not found or access denied', 404);
    }

    // Build context for AI request
    const context = await buildAIContext(projectId, referencedWidgetId);

    const aiRequest: AIRequest = {
      mode,
      query,
      projectId,
      context,
    };

    // Generate AI response
    const aiResponse = await AIService.generateDashboard(aiRequest);

    // Save user message to chat history
    await MessageRepository.create({
      projectId,
      content: query,
      fromUser: true,
    });

    // Save AI response to chat history
    await MessageRepository.create({
      projectId,
      content: aiResponse.message,
      fromUser: false,
    });

    // Return the AI response as JSON
    return Response.json(aiResponse);
  } catch (error) {
    console.error('AI API error:', error);
    
    return createErrorResponse(
      error instanceof Error ? error.message : 'Internal server error',
      500
    );
  }
}
/
**
 * Build AI context from project data
 */
async function buildAIContext(projectId: string, referencedWidgetId?: string) {
  try {
    // Get project with related data
    const project = await ProjectRepository.findByIdAndUserId(projectId, 'system'); // Use system for internal calls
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
        // TODO: Add processed content for AI context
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