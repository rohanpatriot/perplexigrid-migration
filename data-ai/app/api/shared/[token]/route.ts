import { NextRequest } from 'next/server';
import { ProjectShareRepository } from '@/lib/repositories/project-share';
import { createErrorResponse, createSuccessResponse } from '@/lib/api-response';

interface RouteParams {
  params: {
    token: string;
  };
}

/**
 * GET /api/shared/[token]
 * Get a shared project by its share token (no authentication required)
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const projectShare = await ProjectShareRepository.findByToken(params.token);
    
    if (!projectShare) {
      return createErrorResponse('Shared project not found', 404);
    }

    // Check if the share is still valid (not expired)
    if (!ProjectShareRepository.isShareValid(projectShare)) {
      return createErrorResponse('This shared link has expired', 410);
    }

    // Return the project data with sharing information
    return createSuccessResponse({
      project: (projectShare as any).project,
      shareInfo: {
        permission: projectShare.permission,
        expiresAt: projectShare.expiresAt,
        createdAt: projectShare.createdAt,
        isReadonly: projectShare.permission === 'view'
      }
    });
  } catch (error) {
    return createErrorResponse(error, 500);
  }
}