import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { errorTracker } from "@/lib/monitoring/error-tracking";
import { performanceMonitor } from "@/lib/performance/metrics";
import { DatabasePerformance } from "@/lib/database/performance";

/**
 * Monitoring metrics API endpoint
 */
export async function GET(request: NextRequest) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const timeWindow = parseInt(searchParams.get("timeWindow") || "3600000"); // 1 hour default
    const category = searchParams.get("category") || "all";

    let metrics = {};

    switch (category) {
      case "errors":
        metrics = await getErrorMetrics(timeWindow);
        break;
      case "performance":
        metrics = await getPerformanceMetrics(timeWindow);
        break;
      case "database":
        metrics = await getDatabaseMetrics();
        break;
      case "system":
        metrics = getSystemMetrics();
        break;
      default:
        metrics = {
          errors: await getErrorMetrics(timeWindow),
          performance: await getPerformanceMetrics(timeWindow),
          database: await getDatabaseMetrics(),
          system: getSystemMetrics(),
        };
    }

    return NextResponse.json({
      success: true,
      data: metrics,
      timeWindow,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    errorTracker.captureError(
      error as Error,
      { endpoint: "/api/monitoring/metrics" },
      "api"
    );

    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch metrics",
      },
      { status: 500 }
    );
  }
}

async function getErrorMetrics(timeWindow: number) {
  const errorStats = errorTracker.getErrorStats(timeWindow);
  const healthStatus = errorTracker.getHealthStatus();

  return {
    summary: {
      totalErrors: errorStats.totalErrors,
      errorRate: errorStats.errorRate,
      status: healthStatus.status,
    },
    breakdown: {
      byCategory: errorStats.errorsByCategory,
      byLevel: errorStats.errorsByLevel,
    },
    topErrors: errorStats.topErrors.map((error) => ({
      id: error.id,
      name: error.name,
      message: error.message,
      count: error.count,
      category: error.category,
      level: error.level,
      lastSeen: error.lastSeen,
    })),
    trends: generateErrorTrends(timeWindow),
  };
}

async function getPerformanceMetrics(timeWindow: number) {
  const stats = performanceMonitor.getStats(timeWindow);

  // Calculate key performance indicators
  const apiMetrics = Object.entries(stats.stats)
    .filter(([name]) => name.startsWith("api."))
    .reduce((acc, [name, stat]) => {
      acc[name] = {
        avg: stat.avg,
        p95: stat.p95,
        p99: stat.p99,
        count: stat.count,
      };
      return acc;
    }, {} as Record<string, any>);

  const widgetMetrics = Object.entries(stats.stats)
    .filter(([name]) => name.startsWith("widget."))
    .reduce((acc, [name, stat]) => {
      acc[name] = {
        avg: stat.avg,
        count: stat.count,
      };
      return acc;
    }, {} as Record<string, any>);

  return {
    summary: {
      totalRequests: Object.values(apiMetrics).reduce(
        (sum: number, metric: any) => sum + metric.count,
        0
      ),
      avgResponseTime: calculateWeightedAverage(apiMetrics),
      p95ResponseTime: calculateWeightedPercentile(apiMetrics, "p95"),
      p99ResponseTime: calculateWeightedPercentile(apiMetrics, "p99"),
    },
    api: apiMetrics,
    widgets: widgetMetrics,
    trends: generatePerformanceTrends(timeWindow),
  };
}

async function getDatabaseMetrics() {
  const healthMetrics = await DatabasePerformance.getHealthMetrics();
  const slowQueries = await DatabasePerformance.analyzeSlowQueries();
  const connectionPool = await DatabasePerformance.monitorConnectionPool();

  return {
    health: healthMetrics,
    slowQueries: slowQueries.slowQueries.slice(0, 10), // Top 10 slow queries
    connectionPool,
    recommendations: await DatabasePerformance.getOptimizationRecommendations(),
  };
}

function getSystemMetrics() {
  const memory = process.memoryUsage();
  const cpuUsage = process.cpuUsage();

  return {
    memory: {
      heapUsed: memory.heapUsed,
      heapTotal: memory.heapTotal,
      external: memory.external,
      rss: memory.rss,
      heapUsedMB: (memory.heapUsed / 1024 / 1024).toFixed(2),
      heapTotalMB: (memory.heapTotal / 1024 / 1024).toFixed(2),
    },
    cpu: {
      user: cpuUsage.user,
      system: cpuUsage.system,
    },
    uptime: process.uptime(),
    nodeVersion: process.version,
    platform: process.platform,
    arch: process.arch,
  };
}

function generateErrorTrends(timeWindow: number) {
  // Generate hourly error counts for the time window
  const hours = Math.ceil(timeWindow / (60 * 60 * 1000));
  const trends = [];

  for (let i = hours - 1; i >= 0; i--) {
    const hourStart = new Date(Date.now() - i * 60 * 60 * 1000);
    trends.push({
      timestamp: hourStart.toISOString(),
      errors: Math.floor(Math.random() * 10), // Placeholder - would be real data
      warnings: Math.floor(Math.random() * 20),
    });
  }

  return trends;
}

function generatePerformanceTrends(timeWindow: number) {
  // Generate hourly performance metrics for the time window
  const hours = Math.ceil(timeWindow / (60 * 60 * 1000));
  const trends = [];

  for (let i = hours - 1; i >= 0; i--) {
    const hourStart = new Date(Date.now() - i * 60 * 60 * 1000);
    trends.push({
      timestamp: hourStart.toISOString(),
      avgResponseTime: 200 + Math.random() * 300, // Placeholder
      requestCount: Math.floor(Math.random() * 1000),
      errorRate: Math.random() * 0.05,
    });
  }

  return trends;
}

function calculateWeightedAverage(metrics: Record<string, any>): number {
  let totalTime = 0;
  let totalCount = 0;

  Object.values(metrics).forEach((metric: any) => {
    totalTime += metric.avg * metric.count;
    totalCount += metric.count;
  });

  return totalCount > 0 ? totalTime / totalCount : 0;
}

function calculateWeightedPercentile(
  metrics: Record<string, any>,
  percentile: "p95" | "p99"
): number {
  const values = Object.values(metrics).map(
    (metric: any) => metric[percentile]
  );
  return values.length > 0 ? Math.max(...values) : 0;
}
