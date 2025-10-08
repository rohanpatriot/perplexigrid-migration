import { NextRequest } from 'next/server';
import { AIService } from '@/lib/ai/service';
import { createSuccessResponse, createErrorResponse } from '@/lib/api-response';

export async function GET(request: NextRequest) {
  try {
    const healthStatus = await AIService.getHealthStatus();
    
    // Return appropriate HTTP status based on health
    const statusCode = healthStatus.status === 'healthy' ? 200 : 
                      healthStatus.status === 'degraded' ? 206 : 503;
    
    return Response.json(healthStatus, { status: statusCode });
  } catch (error) {
    console.error('Health check error:', error);
    
    return createErrorResponse(
      'Health check failed',
      500
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const testResults = await AIService.testServices();
    
    return createSuccessResponse({
      ...testResults,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Service test error:', error);
    
    return createErrorResponse(
      'Service test failed',
      500
    );
  }
}