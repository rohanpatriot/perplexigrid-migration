import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { ProjectRepository } from '@/lib/repositories/project';
import { ProjectShareRepository } from '@/lib/repositories/project-share';
import { createErrorResponse, createSuccessResponse } from '@/lib/api-response';

interface RouteParams {
  params: {
    id: string;
  };
}

/**
 * POST /api/projects/[id]/share/regenerate
 * Regenerate the share token for a project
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

    // Check if project is currently shared
    const existingShare = await ProjectShareRepository.findByProjectId(params.id);
    if (!existingShare) {
      return createErrorResponse('Project is not currently shared', 400);
    }

    // Regenerate the token
    const newProjectShare = await ProjectShareRepository.regenerateToken(params.id);

    const baseUrl = request.nextUrl.origin;
    const shareUrl = `${baseUrl}/shared/${newProjectShare.shareToken}`;

    return createSuccessResponse({
      isShared: true,
      shareToken: newProjectShare.shareToken,
      permission: newProjectShare.permission,
      expiresAt: newProjectShare.expiresAt,
      shareUrl,
      isValid: ProjectShareRepository.isShareValid(newProjectShare),
      message: 'Share token regenerated successfully'
    });
  } catch (error) {
    return createErrorResponse(error, 500);
  }
}