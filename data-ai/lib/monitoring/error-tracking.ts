import type { ErrorInfo } from "react";

/**
 * Comprehensive error tracking and monitoring system
 */

type ErrorLevel = "error" | "warning" | "info" | "debug";
type ErrorCategory =
  | "api"
  | "database"
  | "ai"
  | "ui"
  | "auth"
  | "file"
  | "system";

type MetricContext = Record<string, unknown>;
type HeaderRecord = Record<string, string | string[] | undefined>;

interface ErrorMiddlewareRequest {
  url?: string;
  method?: string;
  headers?: HeaderRecord;
  user?: { id?: string };
  sessionID?: string;
}

type ErrorMiddlewareResponse = unknown;
type NextFunction = (error?: unknown) => void;

export interface ErrorContext extends Record<string, unknown> {
  userId?: string;
  projectId?: string;
  sessionId?: string;
  userAgent?: string;
  url?: string;
  method?: string;
  timestamp: string;
  environment: string;
  version?: string;
}

export interface ErrorReport {
  id: string;
  name: string;
  message: string;
  stack?: string;
  level: ErrorLevel;
  category: ErrorCategory;
  context: ErrorContext;
  fingerprint: string;
  count: number;
  firstSeen: string;
  lastSeen: string;
}

export interface PerformanceMetric {
  name: string;
  value: number;
  unit: string;
  timestamp: string;
  context: MetricContext;
}

class ErrorTracker {
  private errors: Map<string, ErrorReport> = new Map();
  private metrics: PerformanceMetric[] = [];
  private readonly maxErrors = 1000;
  private readonly maxMetrics = 5000;

  /**
   * Capture and track an error
   */
  captureError(
    error: Error | string,
    context: Partial<ErrorContext> = {},
    category: ErrorReport["category"] = "system",
    level: ErrorReport["level"] = "error"
  ): string {
    const errorObj = typeof error === "string" ? new Error(error) : error;
    const timestamp = new Date().toISOString();

    // Generate fingerprint for error deduplication
    const fingerprint = this.generateFingerprint(errorObj, category);

    // Create error context
    const fullContext: ErrorContext = {
      timestamp,
      environment: process.env.NODE_ENV || "development",
      version: process.env.npm_package_version,
      ...context,
    };

    // Check if error already exists
    const existingError = this.errors.get(fingerprint);

    if (existingError) {
      // Update existing error
      existingError.count++;
      existingError.lastSeen = timestamp;
      existingError.context = { ...existingError.context, ...fullContext };
    } else {
      // Create new error report
      const errorReport: ErrorReport = {
        id: this.generateId(),
        name: errorObj.name,
        message: errorObj.message,
        stack: errorObj.stack,
        level,
        category,
        context: fullContext,
        fingerprint,
        count: 1,
        firstSeen: timestamp,
        lastSeen: timestamp,
      };

      this.errors.set(fingerprint, errorReport);

      // Cleanup old errors if we exceed the limit
      if (this.errors.size > this.maxErrors) {
        this.cleanupOldErrors();
      }
    }

    // Log error based on environment
    this.logError(this.errors.get(fingerprint)!);

    // Send to external monitoring service in production
    if (process.env.NODE_ENV === "production") {
      this.sendToMonitoringService(this.errors.get(fingerprint)!);
    }

    return fingerprint;
  }

  /**
   * Capture performance metric
   */
  captureMetric(
    name: string,
    value: number,
    unit: string = "ms",
    context: MetricContext = {}
  ): void {
    const metric: PerformanceMetric = {
      name,
      value,
      unit,
      timestamp: new Date().toISOString(),
      context,
    };

    this.metrics.push(metric);

    // Cleanup old metrics if we exceed the limit
    if (this.metrics.length > this.maxMetrics) {
      this.metrics = this.metrics.slice(-this.maxMetrics);
    }

    // Log metric in development
    if (process.env.NODE_ENV === "development") {
      console.log(`[Metric] ${name}: ${value}${unit}`, context);
    }
  }

  /**
   * Get error statistics
   */
  getErrorStats(timeWindow: number = 3600000): {
    totalErrors: number;
    errorsByCategory: Record<string, number>;
    errorsByLevel: Record<string, number>;
    topErrors: ErrorReport[];
    errorRate: number;
  } {
    const cutoff = Date.now() - timeWindow;
    const recentErrors = Array.from(this.errors.values()).filter(
      (error) => new Date(error.lastSeen).getTime() > cutoff
    );

    const errorsByCategory: Record<string, number> = {};
    const errorsByLevel: Record<string, number> = {};

    recentErrors.forEach((error) => {
      errorsByCategory[error.category] =
        (errorsByCategory[error.category] || 0) + error.count;
      errorsByLevel[error.level] =
        (errorsByLevel[error.level] || 0) + error.count;
    });

    // Sort errors by count descending
    const topErrors = recentErrors
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const totalErrors = recentErrors.reduce(
      (sum, error) => sum + error.count,
      0
    );
    const errorRate = totalErrors / (timeWindow / 1000); // errors per second

    return {
      totalErrors,
      errorsByCategory,
      errorsByLevel,
      topErrors,
      errorRate,
    };
  }

  /**
   * Get performance metrics
   */
  getMetrics(timeWindow: number = 3600000): {
    totalMetrics: number;
    metricsByName: Record<
      string,
      {
        count: number;
        avg: number;
        min: number;
        max: number;
        latest: number;
      }
    >;
  } {
    const cutoff = Date.now() - timeWindow;
    const recentMetrics = this.metrics.filter(
      (metric) => new Date(metric.timestamp).getTime() > cutoff
    );

    const metricsByName: Record<
      string,
      {
        count: number;
        avg: number;
        min: number;
        max: number;
        latest: number;
      }
    > = {};

    recentMetrics.forEach((metric) => {
      if (!metricsByName[metric.name]) {
        metricsByName[metric.name] = {
          count: 0,
          avg: 0,
          min: Infinity,
          max: -Infinity,
          latest: 0,
        };
      }

      const stats = metricsByName[metric.name];
      stats.count++;
      stats.min = Math.min(stats.min, metric.value);
      stats.max = Math.max(stats.max, metric.value);
      stats.latest = metric.value;
    });

    // Calculate averages
    Object.keys(metricsByName).forEach((name) => {
      const values = recentMetrics
        .filter((m) => m.name === name)
        .map((m) => m.value);

      metricsByName[name].avg =
        values.reduce((sum, val) => sum + val, 0) / values.length;
    });

    return {
      totalMetrics: recentMetrics.length,
      metricsByName,
    };
  }

  /**
   * Get system health status
   */
  getHealthStatus(): {
    status: "healthy" | "warning" | "critical";
    errors: {
      total: number;
      critical: number;
      warnings: number;
    };
    performance: {
      avgResponseTime: number;
      errorRate: number;
    };
    uptime: number;
  } {
    const stats = this.getErrorStats();
    const metrics = this.getMetrics();

    const criticalErrors = stats.errorsByLevel.error || 0;
    const warnings = stats.errorsByLevel.warning || 0;

    // Calculate average response time from API metrics
    const apiMetrics = Object.entries(metrics.metricsByName)
      .filter(([name]) => name.startsWith("api."))
      .map(([, stats]) => stats.avg);

    const avgResponseTime =
      apiMetrics.length > 0
        ? apiMetrics.reduce((sum, avg) => sum + avg, 0) / apiMetrics.length
        : 0;

    // Determine health status
    let status: "healthy" | "warning" | "critical" = "healthy";

    if (criticalErrors > 10 || stats.errorRate > 1 || avgResponseTime > 2000) {
      status = "critical";
    } else if (
      criticalErrors > 5 ||
      warnings > 20 ||
      stats.errorRate > 0.5 ||
      avgResponseTime > 1000
    ) {
      status = "warning";
    }

    return {
      status,
      errors: {
        total: stats.totalErrors,
        critical: criticalErrors,
        warnings,
      },
      performance: {
        avgResponseTime,
        errorRate: stats.errorRate,
      },
      uptime: process.uptime(),
    };
  }

  /**
   * Generate error fingerprint for deduplication
   */
  private generateFingerprint(error: Error, category: ErrorCategory): string {
    const key = `${category}:${error.name}:${error.message}`;
    return this.hashString(key);
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `err_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
  }

  /**
   * Hash string for fingerprinting
   */
  private hashString(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(36);
  }

  /**
   * Log error to console/file
   */
  private logError(error: ErrorReport): void {
    const logData = {
      type: "error",
      id: error.id,
      name: error.name,
      message: error.message,
      level: error.level,
      category: error.category,
      count: error.count,
      context: error.context,
      timestamp: error.lastSeen,
    };

    if (process.env.NODE_ENV === "development") {
      console.error(
        `[${error.level.toUpperCase()}] ${error.category}:`,
        logData
      );
    } else {
      // In production, log as structured JSON for log aggregators
      console.log(JSON.stringify(logData));
    }
  }

  /**
   * Send error to external monitoring service
   */
  private async sendToMonitoringService(error: ErrorReport): Promise<void> {
    try {
      // In a real implementation, this would send to services like:
      // - Sentry
      // - Datadog
      // - New Relic
      // - Google Cloud Error Reporting

      // For now, we'll just log structured data
      console.log(
        JSON.stringify({
          type: "error_report",
          service: "data-ai",
          ...error,
        })
      );
    } catch (sendError) {
      console.error(
        "Failed to send error to monitoring service:",
        sendError
      );
    }
  }

  /**
   * Cleanup old errors
   */
  private cleanupOldErrors(): void {
    const errors = Array.from(this.errors.entries());

    // Sort by last seen date, oldest first
    errors.sort(
      ([, a], [, b]) =>
        new Date(a.lastSeen).getTime() - new Date(b.lastSeen).getTime()
    );

    // Remove oldest 20% of errors
    const removeCount = Math.floor(errors.length * 0.2);
    for (let i = 0; i < removeCount; i++) {
      this.errors.delete(errors[i][0]);
    }
  }

  /**
   * Clear all errors and metrics
   */
  clear(): void {
    this.errors.clear();
    this.metrics = [];
  }

  /**
   * Export error data for analysis
   */
  exportData(): {
    errors: ErrorReport[];
    metrics: PerformanceMetric[];
    exportedAt: string;
  } {
    return {
      errors: Array.from(this.errors.values()),
      metrics: [...this.metrics],
      exportedAt: new Date().toISOString(),
    };
  }
}

// Global error tracker instance
export const errorTracker = new ErrorTracker();

/**
 * Error tracking decorator for methods
 */
export function TrackErrors(category: ErrorCategory = "system") {
  return function <T extends (...args: unknown[]) => unknown | Promise<unknown>>(
    target: object,
    propertyKey: string,
    descriptor: TypedPropertyDescriptor<T>
  ) {
    const originalMethod = descriptor.value;
    if (!originalMethod) {
      return descriptor;
    }

    const className = getConstructorName(target);

    descriptor.value = function (
      this: unknown,
      ...args: Parameters<T>
    ): ReturnType<T> | Promise<ReturnType<T>> {
      try {
        const result = originalMethod.apply(this, args);

        if (isPromiseLike(result)) {
          return Promise.resolve(result).catch((error) => {
            const context: Partial<ErrorContext> = {
              className,
              methodName: propertyKey,
              args: JSON.stringify(args).slice(0, 1000),
            };

            errorTracker.captureError(ensureError(error), context, category);
            throw error;
          }) as Promise<ReturnType<T>>;
        }

        return result as ReturnType<T>;
      } catch (error) {
        const context: Partial<ErrorContext> = {
          className,
          methodName: propertyKey,
          args: JSON.stringify(args).slice(0, 1000),
        };

        errorTracker.captureError(ensureError(error), context, category);
        throw error;
      }
    } as T;

    return descriptor;
  };
}

/**
 * Global error handlers
 */
export function setupGlobalErrorHandlers(): void {
  // Handle unhandled promise rejections
  process.on("unhandledRejection", (reason, promise) => {
    errorTracker.captureError(
      new Error(`Unhandled Promise Rejection: ${reason}`),
      { promise: promise.toString() },
      "system",
      "error"
    );
  });

  // Handle uncaught exceptions
  process.on("uncaughtException", (error) => {
    errorTracker.captureError(
      error,
      { type: "uncaughtException" },
      "system",
      "error"
    );

    // In production, you might want to gracefully shutdown
    if (process.env.NODE_ENV === "production") {
      console.error("Uncaught exception, shutting down gracefully...");
      process.exit(1);
    }
  });

  // Handle process warnings
  process.on("warning", (warning) => {
    errorTracker.captureError(
      new Error(warning.message),
      {
        name: warning.name,
        stack: warning.stack,
        type: "process_warning",
      },
      "system",
      "warning"
    );
  });
}

/**
 * Middleware for Express/Next.js error handling
 */
export function createErrorMiddleware() {
  return (
    error: Error,
    req: ErrorMiddlewareRequest,
    _res: ErrorMiddlewareResponse,
    next: NextFunction
  ) => {
    const context: Partial<ErrorContext> = {
      url: req.url,
      method: req.method,
      userAgent: extractHeader(req.headers, "user-agent"),
      userId: req.user?.id,
      sessionId: req.sessionID,
    };

    errorTracker.captureError(error, context, "api");

    next(error);
  };
}

/**
 * React error boundary integration
 */
import type { ErrorInfo } from "react";

export function captureReactError(error: Error, errorInfo: ErrorInfo): void {
  errorTracker.captureError(
    error,
    {
      componentStack: errorInfo.componentStack,
      type: "react_error_boundary",
    },
    "ui"
  );
}

function getConstructorName(target: object): string {
  const ctor = (target as { constructor?: { name?: string } }).constructor;
  return ctor?.name ?? "Anonymous";
}

function isPromiseLike<T>(value: unknown): value is PromiseLike<T> {
  return (
    typeof value === "object" &&
    value !== null &&
    "then" in value &&
    typeof (value as { then: unknown }).then === "function"
  );
}

function ensureError(value: unknown): Error {
  return value instanceof Error ? value : new Error(String(value));
}

function extractHeader(headers: HeaderRecord | undefined, key: string): string | undefined {
  if (!headers) {
    return undefined;
  }

  const value = headers[key];
  if (Array.isArray(value)) {
    return value.join(", ");
  }

  return value;
}
