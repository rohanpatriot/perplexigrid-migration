import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { CloudStorageService } from '@/lib/storage/google-cloud';
import { DataSourceRepository } from '@/lib/repositories/data-source';
import { ProjectRepository } from '@/lib/repositories/project';
import { createErrorResponse, createSuccessResponse } from '@/lib/api-response';

/**
 * POST /api/upload
 * Upload a file to Google Cloud Storage and create a data source record
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;
    const projectId = formData.get('projectId') as string;
    const name = formData.get('name') as string;

    // Validate required fields
    if (!file) {
      return createErrorResponse('No file provided', 400);
    }

    if (!projectId) {
      return createErrorResponse('Project ID is required', 400);
    }

    // Verify user owns the project
    const project = await ProjectRepository.findByIdAndUserId(projectId, session.user.id);
    if (!project) {
      return createErrorResponse('Project not found', 404);
    }

    // Validate file
    const validation = CloudStorageService.validateFile(file);
    if (!validation.valid) {
      return createErrorResponse(validation.error!, 400);
    }

    // Upload file to Google Cloud Storage
    const filename = await CloudStorageService.uploadFile(
      file,
      session.user.id,
      projectId
    );

    // Create data source record
    const dataSource = await DataSourceRepository.createFile({
      name: name || file.name,
      path: filename,
      projectId,
      addedByAI: false,
    });

    // Get public URL for the file
    const publicUrl = CloudStorageService.getPublicUrl(filename);

    return createSuccessResponse({
      dataSource,
      filename,
      publicUrl,
      message: 'File uploaded successfully',
    }, 201);
  } catch (error) {
    console.error('Error uploading file:', error);
    return createErrorResponse(error, 500);
  }
}

/**
 * GET /api/upload
 * Get upload configuration and limits
 */
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    return createSuccessResponse({
      maxFileSize: 50 * 1024 * 1024, // 50MB
      allowedTypes: [
        'text/plain',
        'text/csv',
        'application/json',
        'application/pdf',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'image/jpeg',
        'image/png',
        'image/gif',
        'image/webp',
      ],
      maxFilenameLength: 255,
    });
  } catch (error) {
    console.error('Error getting upload configuration:', error);
    return createErrorResponse(error, 500);
  }
}