import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import {
  WidgetRepository,
  UpdateWidgetPositionData,
} from '@/lib/repositories/widget';
import { ProjectRepository } from '@/lib/repositories/project';
import { authOptions } from '@/lib/auth';

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const projectId = params.id;
    
    // Verify user owns the project
    const project = await ProjectRepository.findByIdAndUserId(
      projectId,
      session.user.id
    );
    
    if (!project) {
      return Response.json({ error: 'Project not found' }, { status: 404 });
    }

    const body = await request.json();
    const { updates } = body as { updates: UpdateWidgetPositionData[] };

    if (!Array.isArray(updates) || updates.length === 0) {
      return Response.json(
        { error: 'Invalid updates array' },
        { status: 400 }
      );
    }

    // Validate update data
    for (const update of updates) {
      if (!update.id || typeof update.x !== 'number' || typeof update.y !== 'number' ||
          typeof update.w !== 'number' || typeof update.h !== 'number') {
        return Response.json(
          { error: 'Invalid update data format' },
          { status: 400 }
        );
      }

      // Verify widget belongs to this project
      const widget = await WidgetRepository.findByIdAndProjectId(
        update.id,
        projectId
      );
      
      if (!widget) {
        return Response.json(
          { error: `Widget ${update.id} not found in project` },
          { status: 404 }
        );
      }
    }

    // Perform batch update
    await WidgetRepository.updatePositions(updates);

    // Return success response
    return Response.json({
      success: true,
      message: `Updated positions for ${updates.length} widgets`,
      updatedCount: updates.length,
    });

  } catch (error) {
    console.error('Error updating widget positions:', error);
    
    const message = error instanceof Error ? error.message : 'Unknown error';
    return Response.json(
      { error: 'Failed to update widget positions', details: message },
      { status: 500 }
    );
  }
}

// GET endpoint to retrieve current widget positions
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const projectId = params.id;
    
    // Verify user owns the project
    const project = await ProjectRepository.findByIdAndUserId(
      projectId,
      session.user.id
    );
    
    if (!project) {
      return Response.json({ error: 'Project not found' }, { status: 404 });
    }

    // Get all widgets with their positions
    const widgets = await WidgetRepository.findByProjectId(projectId);
    const widgetConfigs = WidgetRepository.toWidgetConfigs(widgets);

    return Response.json({
      widgets: widgetConfigs,
      count: widgets.length,
    });

  } catch (error) {
    console.error('Error fetching widget positions:', error);
    
    const message = error instanceof Error ? error.message : 'Unknown error';
    return Response.json(
      { error: 'Failed to fetch widget positions', details: message },
      { status: 500 }
    );
  }
}
