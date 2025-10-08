import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { WidgetRepository } from '@/lib/repositories/widget';
import { ProjectRepository } from '@/lib/repositories/project';
import { createErrorResponse, createSuccessResponse } from '@/lib/api-response';
import { 
  UpdateWidgetSchema,
  getWidgetDataSchema
} from '@/lib/schemas/widget';
import { ZodError } from 'zod';

interface RouteParams {
  params: {
    id: string;
    widgetId: string;
  };
}

/**
 * GET /api/projects/[id]/widgets/[widgetId]
 * Get a specific widget
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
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

    return createSuccessResponse(widget);
  } catch (error) {
    console.error('Error fetching widget:', error);
    return createErrorResponse(error, 500);
  }
}

/**
 * PUT /api/projects/[id]/widgets/[widgetId]
 * Update a specific widget
 */
export async function PUT(request: NextRequest, { params }: RouteParams) {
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
    const existingWidget = await WidgetRepository.findById(params.widgetId);
    if (!existingWidget) {
      return createErrorResponse('Widget not found', 404);
    }

    if (existingWidget.projectId !== params.id) {
      return createErrorResponse('Widget does not belong to this project', 403);
    }

    const body = await request.json();
    
    // Validate update data
    const validatedData = UpdateWidgetSchema.parse(body);

    // If type is being changed, validate the new data structure
    if (validatedData.type && validatedData.data) {
      const dataSchema = getWidgetDataSchema(validatedData.type);
      if (!dataSchema) {
        return createErrorResponse(`Unsupported widget type: ${validatedData.type}`, 400);
      }
      
      try {
        dataSchema.parse(validatedData.data);
      } catch (dataError) {
        if (dataError instanceof ZodError) {
          return createErrorResponse(
            `Invalid widget data: ${dataError.errors.map(e => e.message).join(', ')}`, 
            400
          );
        }
        throw dataError;
      }
    } else if (validatedData.data && !validatedData.type) {
      // If only data is being updated, validate against existing type
      const dataSchema = getWidgetDataSchema(existingWidget.type);
      if (dataSchema) {
        try {
          dataSchema.parse(validatedData.data);
        } catch (dataError) {
          if (dataError instanceof ZodError) {
            return createErrorResponse(
              `Invalid widget data: ${dataError.errors.map(e => e.message).join(', ')}`, 
              400
            );
          }
          throw dataError;
        }
      }
    }

    // Update widget
    const updatedWidget = await WidgetRepository.update(params.widgetId, validatedData);

    return createSuccessResponse(updatedWidget);
  } catch (error) {
    if (error instanceof ZodError) {
      return createErrorResponse(
        `Validation error: ${error.errors.map(e => e.message).join(', ')}`, 
        400
      );
    }
    
    console.error('Error updating widget:', error);
    return createErrorResponse(error, 500);
  }
}

/**
 * DELETE /api/projects/[id]/widgets/[widgetId]
 * Delete a specific widget
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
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

    // Delete widget
    await WidgetRepository.delete(params.widgetId);

    // Optional: Reorder remaining widgets to maintain sequential positions
    await WidgetRepository.reorderAfterDeletion(params.id);

    return createSuccessResponse({ message: 'Widget deleted successfully' });
  } catch (error) {
    console.error('Error deleting widget:', error);
    return createErrorResponse(error, 500);
  }
}