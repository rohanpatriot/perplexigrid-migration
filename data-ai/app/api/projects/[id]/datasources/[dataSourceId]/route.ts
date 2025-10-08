import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { DataSourceRepository } from '@/lib/repositories/data-source';
import { ProjectRepository } from '@/lib/repositories/project';
import { createErrorResponse, createSuccessResponse, validateRequiredFields } from '@/lib/api-response';

/**
 * GET /api/projects/[id]/datasources/[dataSourceId]
 * Get a specific data source
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string; dataSourceId: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    const { id: projectId, dataSourceId } = params;

    // Verify user owns the project
    const project = await ProjectRepository.findByIdAndUserId(projectId, session.user.id);
    if (!project) {
      return createErrorResponse('Project not found', 404);
    }

    const dataSource = await DataSourceRepository.findById(dataSourceId);
    if (!dataSource) {
      return createErrorResponse('Data source not found', 404);
    }

    // Verify data source belongs to the project
    if (dataSource.projectId !== projectId) {
      return createErrorResponse('Data source not found', 404);
    }

    return createSuccessResponse(dataSource);
  } catch (error) {
    console.error('Error fetching data source:', error);
    return createErrorResponse(error, 500);
  }
}

/**
 * PUT /api/projects/[id]/datasources/[dataSourceId]
 * Update a data source (currently only name updates are supported)
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string; dataSourceId: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    const { id: projectId, dataSourceId } = params;
    const body = await request.json();

    // Validate required fields
    const validationError = validateRequiredFields(body, ['name']);
    if (validationError) {
      return createErrorResponse(validationError, 400);
    }

    // Verify user owns the project
    const project = await ProjectRepository.findByIdAndUserId(projectId, session.user.id);
    if (!project) {
      return createErrorResponse('Project not found', 404);
    }

    // Verify data source exists and belongs to the project
    const existingDataSource = await DataSourceRepository.findById(dataSourceId);
    if (!existingDataSource) {
      return createErrorResponse('Data source not found', 404);
    }

    if (existingDataSource.projectId !== projectId) {
      return createErrorResponse('Data source not found', 404);
    }

    // Update the data source name
    const updatedDataSource = await DataSourceRepository.updateName(dataSourceId, body.name);
    return createSuccessResponse(updatedDataSource);
  } catch (error) {
    console.error('Error updating data source:', error);
    return createErrorResponse(error, 500);
  }
}

/**
 * DELETE /api/projects/[id]/datasources/[dataSourceId]
 * Delete a data source
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string; dataSourceId: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    const { id: projectId, dataSourceId } = params;

    // Verify user owns the project
    const project = await ProjectRepository.findByIdAndUserId(projectId, session.user.id);
    if (!project) {
      return createErrorResponse('Project not found', 404);
    }

    // Verify data source exists and belongs to the project
    const existingDataSource = await DataSourceRepository.findById(dataSourceId);
    if (!existingDataSource) {
      return createErrorResponse('Data source not found', 404);
    }

    if (existingDataSource.projectId !== projectId) {
      return createErrorResponse('Data source not found', 404);
    }

    // Delete the data source
    await DataSourceRepository.delete(dataSourceId);

    // Note: File cleanup from Google Cloud Storage should be handled here
    // if the data source is a file (not a link)
    if (!existingDataSource.isLink) {
      // TODO: Implement Google Cloud Storage file cleanup
      console.log(`TODO: Clean up file from Google Cloud Storage: ${existingDataSource.path}`);
    }

    return createSuccessResponse({ message: 'Data source deleted successfully' });
  } catch (error) {
    console.error('Error deleting data source:', error);
    return createErrorResponse(error, 500);
  }
}