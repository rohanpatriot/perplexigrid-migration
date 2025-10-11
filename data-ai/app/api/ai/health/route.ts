import { NextRequest } from "next/server";
import { AIService } from "@/lib/ai/service";
import { createSuccessResponse, createErrorResponse } from "@/lib/api-response";

export async function GET(request: NextRequest) {
  try {
    const providerStatus = await AIService.testProviders();

    // Determine overall health status
    const isHealthy = providerStatus.perplexity || providerStatus.gemini;
    const isDegraded = providerStatus.perplexity !== providerStatus.gemini;

    const status = isHealthy
      ? isDegraded
        ? "degraded"
        : "healthy"
      : "unhealthy";
    const statusCode =
      status === "healthy" ? 200 : status === "degraded" ? 206 : 503;

    const healthStatus = {
      status,
      providers: providerStatus,
      fallbackAvailable: providerStatus.gemini,
      timestamp: new Date().toISOString(),
    };

    return Response.json(healthStatus, { status: statusCode });
  } catch (error) {
    console.error("Health check error:", error);

    return createErrorResponse("Health check failed", 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const testResults = await AIService.testProviders();

    return createSuccessResponse({
      providers: testResults,
      fallbackEnabled: true,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Service test error:", error);

    return createErrorResponse("Service test failed", 500);
  }
}
