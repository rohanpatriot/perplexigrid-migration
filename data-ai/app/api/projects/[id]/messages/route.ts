import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { MessageRepository } from '@/lib/repositories/message';
import { ProjectRepository } from '@/lib/repositories/project';
import { createErrorResponse, createSuccessResponse, validateRequiredFields } from '@/lib/api-response';

/**
 * GET /api/projects/[id]/messages
 * Get all messages for a project (chat history)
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

    const messages = await MessageRepository.findByProjectId(projectId);
    return createSuccessResponse(messages);
  } catch (error) {
    console.error('Error fetching messages:', error);
    return createErrorResponse(error, 500);
  }
}

/**
 * POST /api/projects/[id]/messages
 * Create a new message in the chat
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
    const validationError = validateRequiredFields(body, ['content', 'fromUser']);
    if (validationError) {
      return createErrorResponse(validationError, 400);
    }

    // Verify user owns the project
    const project = await ProjectRepository.findByIdAndUserId(projectId, session.user.id);
    if (!project) {
      return createErrorResponse('Project not found', 404);
    }

    // Validate fromUser is a boolean
    if (typeof body.fromUser !== 'boolean') {
      return createErrorResponse('fromUser must be a boolean', 400);
    }

    // Validate content is not empty
    if (!body.content || typeof body.content !== 'string' || body.content.trim().length === 0) {
      return createErrorResponse('Content cannot be empty', 400);
    }

    // Create the message
    const message = await MessageRepository.create({
      content: body.content.trim(),
      projectId,
      fromUser: body.fromUser,
    });

    return createSuccessResponse(message, 201);
  } catch (error) {
    console.error('Error creating message:', error);
    return createErrorResponse(error, 500);
  }
}