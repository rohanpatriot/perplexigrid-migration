import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { WidgetRepository } from '@/lib/repositories/widget';
import { ProjectRepository } from '@/lib/repositories/project';
import { createErrorResponse, createSuccessResponse } from '@/lib/api-response';
import { 
  CreateWidgetSchema, 
  UpdateWidgetSchema, 
  BulkPositionUpdateSchema,
  getWidgetDataSchema,
  WidgetType
} from '@/lib/schemas/widget';
import { ZodError } from 'zod';

interface RouteParams {
  params: {
    id: string;
  };
}

/**
 * GET /api/projects/[id]/widgets
 * Get all widgets for a project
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

    const widgets = await WidgetRepository.findByProjectId(params.id);
    return createSuccessResponse(widgets);
  } catch (error) {
    console.error('Error fetching widgets:', error);
    return createErrorResponse(error, 500);
  }
}

/**
 * POST /api/projects/[id]/widgets
 * Create a new widget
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

    const body = await request.json();
    
    // Validate basic widget structure
    const validatedData = CreateWidgetSchema.parse(body);
    
    // Validate widget-specific data based on type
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

    // Get next position if not provided
    const position = validatedData.position ?? await WidgetRepository.getNextPosition(params.id);

    // Create widget
    const widget = await WidgetRepository.create({
      name: validatedData.name,
      type: validatedData.type,
      data: validatedData.data,
      position,
      projectId: params.id
    });

    return createSuccessResponse(widget, 201);
  } catch (error) {
    if (error instanceof ZodError) {
      return createErrorResponse(
        `Validation error: ${error.errors.map(e => e.message).join(', ')}`, 
        400
      );
    }
    
    console.error('Error creating widget:', error);
    return createErrorResponse(error, 500);
  }
}

/**
 * PUT /api/projects/[id]/widgets
 * Bulk update widget positions (for drag-and-drop)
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

    const body = await request.json();
    
    // Validate bulk position update request
    const validatedData = BulkPositionUpdateSchema.parse(body);

    // Verify all widgets belong to this project
    const projectWidgets = await WidgetRepository.findByProjectId(params.id);
    const projectWidgetIds = new Set(projectWidgets.map(w => w.id));
    
    for (const update of validatedData.updates) {
      if (!projectWidgetIds.has(update.id)) {
        return createErrorResponse(`Widget ${update.id} not found in project`, 404);
      }
    }

    // Update positions
    await WidgetRepository.updatePositions(validatedData.updates);

    return createSuccessResponse({ 
      message: 'Widget positions updated successfully',
      updatedCount: validatedData.updates.length 
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return createErrorResponse(
        `Validation error: ${error.errors.map(e => e.message).join(', ')}`, 
        400
      );
    }
    
    console.error('Error updating widget positions:', error);
    return createErrorResponse(error, 500);
  }
}