import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { errorTracker } from "@/lib/monitoring/error-tracking";
import { DatabasePerformance } from "@/lib/database/performance";
import { performanceMonitor } from "@/lib/performance/metrics";

/**
 * Basic health check endpoint
 */
export async function GET(request: NextRequest) {
  const start = performance.now();

  try {
    // Basic health checks
    const checks = {
      database: false,
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      version: process.env.npm_package_version || "unknown",
    };

    // Test database connection
    try {
      await prisma.$queryRaw`SELECT 1`;
      checks.database = true;
    } catch (error) {
      errorTracker.captureError(
        error as Error,
        { check: "database" },
        "database"
      );
    }

    const duration = performance.now() - start;
    performanceMonitor.record("health.check.basic", duration, "ms");

    const status = checks.database ? 200 : 503;

    return NextResponse.json(
      {
        status: checks.database ? "healthy" : "unhealthy",
        checks,
        responseTime: `${duration.toFixed(2)}ms`,
      },
      { status }
    );
  } catch (error) {
    const duration = performance.now() - start;
    errorTracker.captureError(
      error as Error,
      { endpoint: "/api/health" },
      "api"
    );

    return NextResponse.json(
      {
        status: "error",
        error: "Health check failed",
        responseTime: `${duration.toFixed(2)}ms`,
      },
      { status: 500 }
    );
  }
}
