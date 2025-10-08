import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { WidgetRepository } from '@/lib/repositories/widget';
import { ProjectRepository } from '@/lib/repositories/project';
import { createErrorResponse, createSuccessResponse } from '@/lib/api-response';

interface RouteParams {
  params: {
    id: string;
    widgetId: string;
  };
}

/**
 * POST /api/projects/[id]/widgets/[widgetId]/duplicate
 * Duplicate a specific widget
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    // Verify project ownership
    const project = await ProjectRepository.findByIdAndUserId(params.id, session.user.id);
    if (!project) {
      return createErrorResponse('Project not found', 404);
    }

    // Get widget and verify it belongs to the project
    const widget = await WidgetRepository.findById(params.widgetId);
    if (!widget) {
      return createErrorResponse('Widget not found', 404);
    }

    if (widget.projectId !== params.id) {
      return createErrorResponse('Widget does not belong to this project', 403);
    }

    // Duplicate the widget
    const duplicatedWidget = await WidgetRepository.duplicate(params.widgetId);

    return createSuccessResponse(duplicatedWidget, 201);
  } catch (error) {
    console.error('Error duplicating widget:', error);
    return createErrorResponse(error, 500);
  }
}