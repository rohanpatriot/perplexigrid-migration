import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { AIResponseCache } from '@/lib/ai/cache';
import { createSuccessResponse, createErrorResponse } from '@/lib/api-response';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    const stats = AIResponseCache.getStats();
    
    return createSuccessResponse(stats);
  } catch (error) {
    console.error('Cache stats error:', error);
    
    return createErrorResponse(
      'Failed to get cache statistics',
      500
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    const url = new URL(request.url);
    const projectId = url.searchParams.get('projectId');

    if (projectId) {
      // Invalidate cache for specific project
      AIResponseCache.invalidateProject(projectId);
      return createSuccessResponse({ 
        message: `Cache invalidated for project ${projectId}` 
      });
    } else {
      // Clear all cache
      AIResponseCache.clear();
      return createSuccessResponse({ 
        message: 'All cache cleared' 
      });
    }
  } catch (error) {
    console.error('Cache clear error:', error);
    
    return createErrorResponse(
      'Failed to clear cache',
      500
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    // Cleanup expired entries
    AIResponseCache.cleanup();
    
    return createSuccessResponse({ 
      message: 'Cache cleanup completed',
      stats: AIResponseCache.getStats()
    });
  } catch (error) {
    console.error('Cache cleanup error:', error);
    
    return createErrorResponse(
      'Failed to cleanup cache',
      500
    );
  }
}