import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { DataSourceRepository } from '@/lib/repositories/data-source';
import { ProjectRepository } from '@/lib/repositories/project';
import { createErrorResponse, createSuccessResponse } from '@/lib/api-response';

/**
 * GET /api/projects/[id]/datasources/user-added
 * Get user-added data sources for a project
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

    const userAddedSources = await DataSourceRepository.findUserAdded(projectId);
    return createSuccessResponse(userAddedSources);
  } catch (error) {
    console.error('Error fetching user-added data sources:', error);
    return createErrorResponse(error, 500);
  }
}