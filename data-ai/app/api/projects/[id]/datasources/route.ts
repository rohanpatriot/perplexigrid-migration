import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { DataSourceRepository } from '@/lib/repositories/data-source';
import { ProjectRepository } from '@/lib/repositories/project';
import { createErrorResponse, createSuccessResponse, validateRequiredFields } from '@/lib/api-response';

/**
 * GET /api/projects/[id]/datasources
 * Get all data sources for a project
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    const projectId = params.id;

    // Verify user owns the project
    const project = await ProjectRepository.findByIdAndUserId(projectId, session.user.id);
    if (!project) {
      return createErrorResponse('Project not found', 404);
    }

    const dataSources = await DataSourceRepository.findByProjectId(projectId);
    return createSuccessResponse(dataSources);
  } catch (error) {
    console.error('Error fetching data sources:', error);
    return createErrorResponse(error, 500);
  }
}

/**
 * POST /api/projects/[id]/datasources
 * Create a new data source (link-based)
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    const projectId = params.id;
    const body = await request.json();

    // Validate required fields
    const validationError = validateRequiredFields(body, ['name', 'url']);
    if (validationError) {
      return createErrorResponse(validationError, 400);
    }

    // Verify user owns the project
    const project = await ProjectRepository.findByIdAndUserId(projectId, session.user.id);
    if (!project) {
      return createErrorResponse('Project not found', 404);
    }

    // Validate URL format
    try {
      new URL(body.url);
    } catch {
      return createErrorResponse('Invalid URL format', 400);
    }

    // Check if data source with this URL already exists
    const existingDataSource = await DataSourceRepository.existsByPath(projectId, body.url);
    if (existingDataSource) {
      return createErrorResponse('Data source with this URL already exists', 409);
    }

    // Create link-based data source
    const dataSource = await DataSourceRepository.createLink({
      name: body.name,
      url: body.url,
      projectId,
      addedByAI: body.addedByAI || false,
    });

    return createSuccessResponse(dataSource, 201);
  } catch (error) {
    console.error('Error creating data source:', error);
    return createErrorResponse(error, 500);
  }
}