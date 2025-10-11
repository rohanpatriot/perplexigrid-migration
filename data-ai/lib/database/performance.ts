import { PrismaClient } from "@prisma/client";
import { performanceMonitor } from "@/lib/performance/metrics";

/**
 * Database performance monitoring and optimization utilities
 */
export class DatabasePerformance {
  private static prisma: PrismaClient;

  static initialize(prismaClient: PrismaClient) {
    this.prisma = prismaClient;
  }

  /**
   * Monitor database connection pool metrics
   */
  static async monitorConnectionPool(): Promise<{
    openConnections: number;
    busyConnections: number;
    idleConnections: number;
    totalOpened: number;
  }> {
    try {
      const metrics = await this.prisma.$metrics.json();

      const openConnections =
        metrics.counters.find(
          (c: any) => c.key === "prisma_pool_connections_open"
        )?.value || 0;

      const busyConnections =
        metrics.gauges.find(
          (g: any) => g.key === "prisma_pool_connections_busy"
        )?.value || 0;

      const idleConnections =
        metrics.gauges.find(
          (g: any) => g.key === "prisma_pool_connections_idle"
        )?.value || 0;

      const totalOpened =
        metrics.gauges.find(
          (g: any) => g.key === "prisma_pool_connections_opened_total"
        )?.value || 0;

      // Record metrics
      performanceMonitor.record("db.pool.open", openConnections, "count");
      performanceMonitor.record("db.pool.busy", busyConnections, "count");
      performanceMonitor.record("db.pool.idle", idleConnections, "count");
      performanceMonitor.record("db.pool.total_opened", totalOpened, "count");

      return {
        openConnections,
        busyConnections,
        idleConnections,
        totalOpened,
      };
    } catch (error) {
      console.error("Failed to get connection pool metrics:", error);
      return {
        openConnections: 0,
        busyConnections: 0,
        idleConnections: 0,
        totalOpened: 0,
      };
    }
  }

  /**
   * Monitor query performance
   */
  static async monitorQuery<T>(
    operation: string,
    table: string,
    queryFn: () => Promise<T>
  ): Promise<T> {
    const start = performance.now();
    let success = true;

    try {
      const result = await queryFn();
      return result;
    } catch (error) {
      success = false;
      throw error;
    } finally {
      const duration = performance.now() - start;
      performanceMonitor.recordDatabaseQuery(
        operation,
        table,
        duration,
        success
      );
    }
  }

  /**
   * Analyze slow queries
   */
  static async analyzeSlowQueries(thresholdMs: number = 1000): Promise<{
    slowQueries: Array<{
      operation: string;
      table: string;
      avgDuration: number;
      count: number;
      maxDuration: number;
    }>;
    totalSlowQueries: number;
  }> {
    const stats = performanceMonitor.getStats();
    const slowQueries: Array<{
      operation: string;
      table: string;
      avgDuration: number;
      count: number;
      maxDuration: number;
    }> = [];

    Object.entries(stats.stats).forEach(([metricName, metricStats]) => {
      if (metricName.startsWith("db.query.") && metricStats.avg > thresholdMs) {
        const parts = metricName.split(".");
        const operation = parts[2] || "unknown";
        const table = parts[3] || "unknown";

        slowQueries.push({
          operation,
          table,
          avgDuration: metricStats.avg,
          count: metricStats.count,
          maxDuration: metricStats.max,
        });
      }
    });

    // Sort by average duration descending
    slowQueries.sort((a, b) => b.avgDuration - a.avgDuration);

    return {
      slowQueries,
      totalSlowQueries: slowQueries.length,
    };
  }

  /**
   * Get database health metrics
   */
  static async getHealthMetrics(): Promise<{
    connectionPool: {
      openConnections: number;
      busyConnections: number;
      idleConnections: number;
      utilization: number;
    };
    queryPerformance: {
      avgQueryTime: number;
      slowQueries: number;
      errorRate: number;
    };
    status: "healthy" | "warning" | "critical";
  }> {
    const poolMetrics = await this.monitorConnectionPool();
    const slowQueryAnalysis = await this.analyzeSlowQueries();
    const stats = performanceMonitor.getStats();

    // Calculate query performance metrics
    const dbQueries = Object.entries(stats.stats).filter(([name]) =>
      name.startsWith("db.query.")
    );

    const totalQueries = dbQueries.reduce(
      (sum, [, stat]) => sum + stat.count,
      0
    );
    const avgQueryTime =
      dbQueries.reduce((sum, [, stat]) => sum + stat.avg * stat.count, 0) /
      Math.max(totalQueries, 1);

    const utilization =
      poolMetrics.openConnections > 0
        ? (poolMetrics.busyConnections / poolMetrics.openConnections) * 100
        : 0;

    // Determine health status
    let status: "healthy" | "warning" | "critical" = "healthy";

    if (
      utilization > 90 ||
      slowQueryAnalysis.totalSlowQueries > 10 ||
      avgQueryTime > 500
    ) {
      status = "critical";
    } else if (
      utilization > 70 ||
      slowQueryAnalysis.totalSlowQueries > 5 ||
      avgQueryTime > 200
    ) {
      status = "warning";
    }

    return {
      connectionPool: {
        openConnections: poolMetrics.openConnections,
        busyConnections: poolMetrics.busyConnections,
        idleConnections: poolMetrics.idleConnections,
        utilization,
      },
      queryPerformance: {
        avgQueryTime,
        slowQueries: slowQueryAnalysis.totalSlowQueries,
        errorRate: 0, // TODO: Calculate from error metrics
      },
      status,
    };
  }

  /**
   * Optimize database queries with recommendations
   */
  static async getOptimizationRecommendations(): Promise<{
    recommendations: Array<{
      type: "index" | "query" | "connection" | "cache";
      priority: "high" | "medium" | "low";
      description: string;
      impact: string;
    }>;
  }> {
    const healthMetrics = await this.getHealthMetrics();
    const slowQueries = await this.analyzeSlowQueries();
    const recommendations: Array<{
      type: "index" | "query" | "connection" | "cache";
      priority: "high" | "medium" | "low";
      description: string;
      impact: string;
    }> = [];

    // Connection pool recommendations
    if (healthMetrics.connectionPool.utilization > 80) {
      recommendations.push({
        type: "connection",
        priority: "high",
        description:
          "Connection pool utilization is high. Consider increasing connection_limit in DATABASE_URL.",
        impact:
          "Reduces connection timeouts and improves concurrent query performance",
      });
    }

    // Slow query recommendations
    if (slowQueries.totalSlowQueries > 0) {
      slowQueries.slowQueries.slice(0, 3).forEach((query) => {
        recommendations.push({
          type: "index",
          priority: query.avgDuration > 2000 ? "high" : "medium",
          description: `Slow ${query.operation} queries on ${
            query.table
          } table (avg: ${query.avgDuration.toFixed(
            2
          )}ms). Consider adding indexes.`,
          impact:
            "Significantly improves query performance and reduces database load",
        });
      });
    }

    // Query optimization recommendations
    if (healthMetrics.queryPerformance.avgQueryTime > 200) {
      recommendations.push({
        type: "query",
        priority: "medium",
        description:
          "Average query time is high. Review N+1 queries and consider using include/select for related data.",
        impact: "Reduces overall response time and database load",
      });
    }

    // Caching recommendations
    if (healthMetrics.queryPerformance.avgQueryTime > 100) {
      recommendations.push({
        type: "cache",
        priority: "medium",
        description:
          "Consider implementing query result caching for frequently accessed data.",
        impact: "Reduces database load and improves response times",
      });
    }

    return { recommendations };
  }

  /**
   * Run database health check
   */
  static async healthCheck(): Promise<{
    healthy: boolean;
    latency: number;
    connectionPool: any;
    timestamp: string;
  }> {
    const start = performance.now();

    try {
      // Simple query to test database connectivity
      await this.prisma.$queryRaw`SELECT 1`;
      const latency = performance.now() - start;

      const connectionPool = await this.monitorConnectionPool();

      return {
        healthy: true,
        latency,
        connectionPool,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      const latency = performance.now() - start;

      return {
        healthy: false,
        latency,
        connectionPool: null,
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Generate performance report
   */
  static async generatePerformanceReport(): Promise<{
    summary: {
      totalQueries: number;
      avgQueryTime: number;
      slowQueries: number;
      connectionUtilization: number;
      status: string;
    };
    details: {
      connectionPool: any;
      slowQueries: any;
      recommendations: any;
    };
    timestamp: string;
  }> {
    const healthMetrics = await this.getHealthMetrics();
    const slowQueries = await this.analyzeSlowQueries();
    const recommendations = await this.getOptimizationRecommendations();
    const stats = performanceMonitor.getStats();

    const totalQueries = Object.entries(stats.stats)
      .filter(([name]) => name.startsWith("db.query."))
      .reduce((sum, [, stat]) => sum + stat.count, 0);

    return {
      summary: {
        totalQueries,
        avgQueryTime: healthMetrics.queryPerformance.avgQueryTime,
        slowQueries: slowQueries.totalSlowQueries,
        connectionUtilization: healthMetrics.connectionPool.utilization,
        status: healthMetrics.status,
      },
      details: {
        connectionPool: healthMetrics.connectionPool,
        slowQueries: slowQueries.slowQueries,
        recommendations: recommendations.recommendations,
      },
      timestamp: new Date().toISOString(),
    };
  }
}

/**
 * Database query optimization decorator
 */
export function OptimizedQuery(table: string, operation: string) {
  return function (
    target: any,
    propertyKey: string,
    descriptor: PropertyDescriptor
  ) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      return DatabasePerformance.monitorQuery(operation, table, () =>
        originalMethod.apply(this, args)
      );
    };

    return descriptor;
  };
}

/**
 * Connection pool monitoring middleware
 */
export async function monitorConnectionPool() {
  return DatabasePerformance.monitorConnectionPool();
}

/**
 * Database performance metrics for monitoring dashboards
 */
export async function getDatabaseMetrics() {
  return DatabasePerformance.getHealthMetrics();
}
