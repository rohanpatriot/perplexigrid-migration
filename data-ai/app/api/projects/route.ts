import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { ProjectRepository } from '@/lib/repositories/project';
import { createErrorResponse, createSuccessResponse, validateRequiredFields } from '@/lib/api-response';

/**
 * GET /api/projects
 * Get all projects for the authenticated user
 */
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    const projects = await ProjectRepository.findByUserId(session.user.id);
    return createSuccessResponse(projects);
  } catch (error) {
    return createErrorResponse(error, 500);
  }
}

/**
 * POST /api/projects
 * Create a new project for the authenticated user
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    const body = await request.json();
    
    // Validate required fields
    const validationError = validateRequiredFields(body, ['name']);
    if (validationError) {
      return createErrorResponse(validationError, 400);
    }

    // Validate name length
    if (body.name.trim().length === 0) {
      return createErrorResponse('Project name cannot be empty', 400);
    }

    if (body.name.length > 100) {
      return createErrorResponse('Project name cannot exceed 100 characters', 400);
    }

    // Validate description length if provided
    if (body.description && body.description.length > 500) {
      return createErrorResponse('Project description cannot exceed 500 characters', 400);
    }

    const projectData = {
      name: body.name.trim(),
      description: body.description?.trim() || '',
      userId: session.user.id,
    };

    const project = await ProjectRepository.create(projectData);
    return createSuccessResponse(project, 201);
  } catch (error) {
    return createErrorResponse(error, 500);
  }
}