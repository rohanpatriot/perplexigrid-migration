import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { ProjectRepository } from '@/lib/repositories/project';
import { ProjectShareRepository } from '@/lib/repositories/project-share';
import { createErrorResponse, createSuccessResponse, validateRequiredFields } from '@/lib/api-response';

interface RouteParams {
  params: {
    id: string;
  };
}

/**
 * GET /api/projects/[id]
 * Get a specific project by ID (user must own the project)
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    const project = await ProjectRepository.findByIdAndUserId(params.id, session.user.id);
    
    if (!project) {
      return createErrorResponse('Project not found', 404);
    }

    return createSuccessResponse(project);
  } catch (error) {
    return createErrorResponse(error, 500);
  }
}

/**
 * PUT /api/projects/[id]
 * Update a specific project (user must own the project)
 */
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    // Verify project ownership
    const existingProject = await ProjectRepository.findByIdAndUserId(params.id, session.user.id);
    if (!existingProject) {
      return createErrorResponse('Project not found', 404);
    }

    const body = await request.json();
    
    // Validate input
    if (body.name !== undefined) {
      if (typeof body.name !== 'string' || body.name.trim().length === 0) {
        return createErrorResponse('Project name cannot be empty', 400);
      }
      if (body.name.length > 100) {
        return createErrorResponse('Project name cannot exceed 100 characters', 400);
      }
    }

    if (body.description !== undefined) {
      if (typeof body.description !== 'string') {
        return createErrorResponse('Project description must be a string', 400);
      }
      if (body.description.length > 500) {
        return createErrorResponse('Project description cannot exceed 500 characters', 400);
      }
    }

    if (body.theme !== undefined) {
      if (typeof body.theme !== 'string') {
        return createErrorResponse('Project theme must be a string', 400);
      }
    }

    // Prepare update data
    const updateData: any = {};
    if (body.name !== undefined) updateData.name = body.name.trim();
    if (body.description !== undefined) updateData.description = body.description.trim();
    if (body.theme !== undefined) updateData.theme = body.theme;

    const updatedProject = await ProjectRepository.update(params.id, updateData);
    return createSuccessResponse(updatedProject);
  } catch (error) {
    return createErrorResponse(error, 500);
  }
}

/**
 * DELETE /api/projects/[id]
 * Delete a specific project (user must own the project)
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    // Verify project ownership
    const existingProject = await ProjectRepository.findByIdAndUserId(params.id, session.user.id);
    if (!existingProject) {
      return createErrorResponse('Project not found', 404);
    }

    await ProjectRepository.delete(params.id);
    return createSuccessResponse({ message: 'Project deleted successfully' });
  } catch (error) {
    return createErrorResponse(error, 500);
  }
}