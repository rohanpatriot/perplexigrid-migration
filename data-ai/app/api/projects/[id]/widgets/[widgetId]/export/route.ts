import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { WidgetRepository } from '@/lib/repositories/widget';
import { ProjectRepository } from '@/lib/repositories/project';
import { createErrorResponse, createSuccessResponse } from '@/lib/api-response';
import { WidgetExportSchema } from '@/lib/schemas/widget';
import { ZodError } from 'zod';

interface RouteParams {
  params: {
    id: string;
    widgetId: string;
  };
}

/**
 * POST /api/projects/[id]/widgets/[widgetId]/export
 * Export a specific widget in various formats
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

    const body = await request.json();
    
    // Validate export parameters
    const validatedData = WidgetExportSchema.parse(body);

    // Handle different export formats
    switch (validatedData.format) {
      case 'json':
        // Return widget data as JSON
        const exportData = {
          id: widget.id,
          name: widget.name,
          type: widget.type,
          data: widget.data,
          position: widget.position,
          createdAt: widget.createdAt,
          updatedAt: widget.updatedAt,
          exportedAt: new Date().toISOString(),
          exportedBy: session.user.email || session.user.id
        };

        return new Response(JSON.stringify(exportData, null, 2), {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'Content-Disposition': `attachment; filename="${widget.name.replace(/[^a-zA-Z0-9]/g, '_')}_${widget.id}.json"`
          }
        });

      case 'png':
      case 'pdf':
        // For PNG/PDF export, we'll return metadata that the frontend can use
        // The actual rendering will be done client-side using html2canvas or similar
        const exportMetadata = {
          widgetId: widget.id,
          name: widget.name,
          type: widget.type,
          format: validatedData.format,
          quality: validatedData.quality || 1,
          width: validatedData.width || 800,
          height: validatedData.height || 600,
          exportUrl: `/api/projects/${params.id}/widgets/${params.widgetId}/export`,
          renderUrl: `/projects/${params.id}?widget=${params.widgetId}&export=true`
        };

        return createSuccessResponse(exportMetadata);

      default:
        return createErrorResponse(`Unsupported export format: ${validatedData.format}`, 400);
    }
  } catch (error) {
    if (error instanceof ZodError) {
      return createErrorResponse(
        `Validation error: ${error.errors.map(e => e.message).join(', ')}`, 
        400
      );
    }
    
    console.error('Error exporting widget:', error);
    return createErrorResponse(error, 500);
  }
}

/**
 * GET /api/projects/[id]/widgets/[widgetId]/export
 * Get export metadata for a widget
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

    // Return export options and metadata
    const exportInfo = {
      widgetId: widget.id,
      name: widget.name,
      type: widget.type,
      supportedFormats: ['json', 'png', 'pdf'],
      defaultOptions: {
        quality: 1,
        width: 800,
        height: 600
      },
      exportUrl: `/api/projects/${params.id}/widgets/${params.widgetId}/export`
    };

    return createSuccessResponse(exportInfo);
  } catch (error) {
    console.error('Error getting export info:', error);
    return createErrorResponse(error, 500);
  }
}