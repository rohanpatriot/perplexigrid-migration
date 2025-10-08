import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { MessageRepository } from '@/lib/repositories/message';
import { ProjectRepository } from '@/lib/repositories/project';
import { createErrorResponse, createSuccessResponse } from '@/lib/api-response';
import { prisma } from '@/lib/db';

/**
 * GET /api/projects/[id]/messages/[messageId]
 * Get a specific message
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string; messageId: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    const { id: projectId, messageId } = params;

    // Verify user owns the project
    const project = await ProjectRepository.findByIdAndUserId(projectId, session.user.id);
    if (!project) {
      return createErrorResponse('Project not found', 404);
    }

    // Get the message and verify it belongs to the project
    const message = await prisma.message.findFirst({
      where: {
        id: messageId,
        projectId: projectId,
      },
    });

    if (!message) {
      return createErrorResponse('Message not found', 404);
    }

    return createSuccessResponse(message);
  } catch (error) {
    console.error('Error fetching message:', error);
    return createErrorResponse(error, 500);
  }
}

/**
 * DELETE /api/projects/[id]/messages/[messageId]
 * Delete a specific message
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string; messageId: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    const { id: projectId, messageId } = params;

    // Verify user owns the project
    const project = await ProjectRepository.findByIdAndUserId(projectId, session.user.id);
    if (!project) {
      return createErrorResponse('Project not found', 404);
    }

    // Verify message exists and belongs to the project
    const existingMessage = await prisma.message.findFirst({
      where: {
        id: messageId,
        projectId: projectId,
      },
    });

    if (!existingMessage) {
      return createErrorResponse('Message not found', 404);
    }

    // Delete the message
    await prisma.message.delete({
      where: { id: messageId },
    });

    return createSuccessResponse({ message: 'Message deleted successfully' });
  } catch (error) {
    console.error('Error deleting message:', error);
    return createErrorResponse(error, 500);
  }
}