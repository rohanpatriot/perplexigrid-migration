import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { errorTracker } from "@/lib/monitoring/error-tracking";
import { DatabasePerformance } from "@/lib/database/performance";
import { performanceMonitor } from "@/lib/performance/metrics";
import { CacheManager } from "@/lib/cache";

/**
 * Detailed health check endpoint (requires authentication)
 */
export async function GET(request: NextRequest) {
  const start = performance.now();

  try {
    // Check authentication for detailed health info
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Comprehensive health checks
    const healthData = {
      status: "healthy" as "healthy" | "warning" | "critical",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: process.env.npm_package_version || "unknown",
      environment: process.env.NODE_ENV || "development",
      checks: {
        database: await checkDatabase(),
        cache: await checkCache(),
        ai: await checkAI(),
        storage: await checkStorage(),
      },
      performance: await getPerformanceMetrics(),
      errors: getErrorMetrics(),
      system: getSystemMetrics(),
    };

    // Determine overall health status
    const failedChecks = Object.values(healthData.checks).filter(
      (check) => !check.healthy
    );
    if (failedChecks.length > 0) {
      healthData.status = failedChecks.length > 2 ? "critical" : "warning";
    }

    const duration = performance.now() - start;
    performanceMonitor.record("health.check.detailed", duration, "ms");

    const status =
      healthData.status === "healthy"
        ? 200
        : healthData.status === "warning"
        ? 200
        : 503;

    return NextResponse.json(
      {
        ...healthData,
        responseTime: `${duration.toFixed(2)}ms`,
      },
      { status }
    );
  } catch (error) {
    const duration = performance.now() - start;
    errorTracker.captureError(
      error as Error,
      { endpoint: "/api/health/detailed" },
      "api"
    );

    return NextResponse.json(
      {
        status: "error",
        error: "Detailed health check failed",
        responseTime: `${duration.toFixed(2)}ms`,
      },
      { status: 500 }
    );
  }
}

async function checkDatabase() {
  try {
    const dbStart = performance.now();

    // Test basic connectivity
    await prisma.$queryRaw`SELECT 1`;

    // Test a simple query
    const userCount = await prisma.user.count();

    // Get connection pool metrics
    const poolMetrics = await DatabasePerformance.monitorConnectionPool();

    const duration = performance.now() - dbStart;

    return {
      healthy: true,
      responseTime: `${duration.toFixed(2)}ms`,
      userCount,
      connectionPool: poolMetrics,
    };
  } catch (error) {
    errorTracker.captureError(
      error as Error,
      { check: "database" },
      "database"
    );
    return {
      healthy: false,
      error: error instanceof Error ? error.message : "Database check failed",
    };
  }
}

async function checkCache() {
  try {
    const cacheStart = performance.now();

    // Test cache functionality
    const testKey = "health-check-test";
    const testValue = { timestamp: Date.now() };

    // This would test cache if we had a cache implementation
    // For now, just return cache stats
    const stats = CacheManager.getStats();

    const duration = performance.now() - cacheStart;

    return {
      healthy: true,
      responseTime: `${duration.toFixed(2)}ms`,
      stats,
    };
  } catch (error) {
    errorTracker.captureError(error as Error, { check: "cache" }, "system");
    return {
      healthy: false,
      error: error instanceof Error ? error.message : "Cache check failed",
    };
  }
}

async function checkAI() {
  try {
    const aiStart = performance.now();

    // Check AI service availability (without making actual requests)
    const hasPerplexityKey = !!process.env.PERPLEXITY_API_KEY;
    const hasGoogleKey = !!process.env.GOOGLE_CLOUD_PROJECT_ID;

    const duration = performance.now() - aiStart;

    return {
      healthy: hasPerplexityKey || hasGoogleKey,
      responseTime: `${duration.toFixed(2)}ms`,
      providers: {
        perplexity: hasPerplexityKey,
        gemini: hasGoogleKey,
      },
    };
  } catch (error) {
    errorTracker.captureError(error as Error, { check: "ai" }, "ai");
    return {
      healthy: false,
      error: error instanceof Error ? error.message : "AI check failed",
    };
  }
}

async function checkStorage() {
  try {
    const storageStart = performance.now();

    // Check Google Cloud Storage configuration
    const hasStorageConfig = !!(
      process.env.GOOGLE_CLOUD_PROJECT_ID &&
      process.env.GOOGLE_CLOUD_STORAGE_BUCKET
    );

    const duration = performance.now() - storageStart;

    return {
      healthy: hasStorageConfig,
      responseTime: `${duration.toFixed(2)}ms`,
      configured: hasStorageConfig,
    };
  } catch (error) {
    errorTracker.captureError(error as Error, { check: "storage" }, "file");
    return {
      healthy: false,
      error: error instanceof Error ? error.message : "Storage check failed",
    };
  }
}

async function getPerformanceMetrics() {
  const stats = performanceMonitor.getStats();

  return {
    totalMetrics: stats.totalMetrics,
    avgResponseTime: calculateAverageResponseTime(stats.stats),
    slowQueries: await DatabasePerformance.analyzeSlowQueries(),
  };
}

function getErrorMetrics() {
  const errorStats = errorTracker.getErrorStats();
  const healthStatus = errorTracker.getHealthStatus();

  return {
    totalErrors: errorStats.totalErrors,
    errorRate: errorStats.errorRate,
    errorsByCategory: errorStats.errorsByCategory,
    healthStatus: healthStatus.status,
  };
}

function getSystemMetrics() {
  const memory = process.memoryUsage();

  return {
    memory: {
      used: `${(memory.heapUsed / 1024 / 1024).toFixed(2)} MB`,
      total: `${(memory.heapTotal / 1024 / 1024).toFixed(2)} MB`,
      external: `${(memory.external / 1024 / 1024).toFixed(2)} MB`,
      rss: `${(memory.rss / 1024 / 1024).toFixed(2)} MB`,
    },
    uptime: `${(process.uptime() / 60).toFixed(2)} minutes`,
    nodeVersion: process.version,
    platform: process.platform,
    arch: process.arch,
  };
}

function calculateAverageResponseTime(stats: Record<string, any>): number {
  const apiMetrics = Object.entries(stats)
    .filter(([name]) => name.startsWith("api."))
    .map(([, stat]) => stat.avg);

  return apiMetrics.length > 0
    ? apiMetrics.reduce((sum, avg) => sum + avg, 0) / apiMetrics.length
    : 0;
}
