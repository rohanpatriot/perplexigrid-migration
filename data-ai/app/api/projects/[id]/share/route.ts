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
 * GET /api/projects/[id]/share
 * Get sharing information for a project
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

    const projectShare = await ProjectShareRepository.findByProjectId(params.id);
    
    if (!projectShare) {
      return createSuccessResponse({ 
        isShared: false,
        shareToken: null,
        permission: null,
        expiresAt: null,
        shareUrl: null
      });
    }

    const baseUrl = request.nextUrl.origin;
    const shareUrl = `${baseUrl}/shared/${projectShare.shareToken}`;

    return createSuccessResponse({
      isShared: true,
      shareToken: projectShare.shareToken,
      permission: projectShare.permission,
      expiresAt: projectShare.expiresAt,
      shareUrl,
      isValid: ProjectShareRepository.isShareValid(projectShare)
    });
  } catch (error) {
    return createErrorResponse(error, 500);
  }
}

/**
 * POST /api/projects/[id]/share
 * Create or update project sharing settings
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
    
    // Validate permission
    const validPermissions = ['view', 'edit'];
    const permission = body.permission || 'view';
    if (!validPermissions.includes(permission)) {
      return createErrorResponse('Invalid permission. Must be "view" or "edit"', 400);
    }

    // Validate expiration date if provided
    let expiresAt: Date | undefined;
    if (body.expiresAt) {
      expiresAt = new Date(body.expiresAt);
      if (isNaN(expiresAt.getTime())) {
        return createErrorResponse('Invalid expiration date', 400);
      }
      if (expiresAt <= new Date()) {
        return createErrorResponse('Expiration date must be in the future', 400);
      }
    }

    // Check if share already exists
    const existingShare = await ProjectShareRepository.findByProjectId(params.id);
    
    let projectShare;
    if (existingShare) {
      // Update existing share
      projectShare = await ProjectShareRepository.update(params.id, {
        permission,
        expiresAt: expiresAt || null,
      });
    } else {
      // Create new share
      projectShare = await ProjectShareRepository.create({
        projectId: params.id,
        permission,
        expiresAt,
      });
    }

    const baseUrl = request.nextUrl.origin;
    const shareUrl = `${baseUrl}/shared/${projectShare.shareToken}`;

    return createSuccessResponse({
      isShared: true,
      shareToken: projectShare.shareToken,
      permission: projectShare.permission,
      expiresAt: projectShare.expiresAt,
      shareUrl,
      isValid: ProjectShareRepository.isShareValid(projectShare)
    }, existingShare ? 200 : 201);
  } catch (error) {
    return createErrorResponse(error, 500);
  }
}

/**
 * DELETE /api/projects/[id]/share
 * Disable project sharing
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

    const existingShare = await ProjectShareRepository.findByProjectId(params.id);
    if (!existingShare) {
      return createErrorResponse('Project is not currently shared', 404);
    }

    await ProjectShareRepository.delete(params.id);
    
    return createSuccessResponse({ 
      message: 'Project sharing disabled successfully',
      isShared: false 
    });
  } catch (error) {
    return createErrorResponse(error, 500);
  }
}