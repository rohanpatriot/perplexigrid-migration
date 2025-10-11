/**
 * Performance monitoring and metrics collection
 */

export interface PerformanceMetric {
  name: string;
  value: number;
  unit: "ms" | "bytes" | "count" | "percentage";
  timestamp: number;
  metadata?: Record<string, unknown>;
}

export interface WebVitalsMetric {
  id: string;
  name: "CLS" | "FID" | "FCP" | "LCP" | "TTFB" | "INP";
  value: number;
  rating: "good" | "needs-improvement" | "poor";
  delta: number;
  navigationType: string;
}

interface PerformanceMemoryInfo {
  usedJSHeapSize: number;
  totalJSHeapSize: number;
  jsHeapSizeLimit: number;
}

type PerformanceWithOptionalMemory = Performance & {
  memory?: PerformanceMemoryInfo;
};

type LayoutShiftEntry = PerformanceEntry & {
  value: number;
  hadRecentInput: boolean;
};

class PerformanceMonitor {
  private metrics: PerformanceMetric[] = [];
  private readonly maxMetrics = 1000;

  /**
   * Record a performance metric
   */
  record(
    name: string,
    value: number,
    unit: PerformanceMetric["unit"],
    metadata?: Record<string, unknown>
  ) {
    const metric: PerformanceMetric = {
      name,
      value,
      unit,
      timestamp: Date.now(),
      metadata,
    };

    this.metrics.push(metric);

    // Keep only the most recent metrics
    if (this.metrics.length > this.maxMetrics) {
      this.metrics = this.metrics.slice(-this.maxMetrics);
    }

    // Log to console in development
    if (process.env.NODE_ENV === "development") {
      console.log(`[Performance] ${name}: ${value}${unit}`, metadata);
    }

    // Send to monitoring service in production
    if (process.env.NODE_ENV === "production") {
      this.sendToMonitoring(metric);
    }
  }

  /**
   * Time a function execution
   */
  async time<T>(
    name: string,
    fn: () => Promise<T>,
    metadata?: Record<string, unknown>
  ): Promise<T> {
    const start = performance.now();
    try {
      const result = await fn();
      const duration = performance.now() - start;
      this.record(name, duration, "ms", { ...metadata, success: true });
      return result;
    } catch (error) {
      const duration = performance.now() - start;
      this.record(name, duration, "ms", {
        ...metadata,
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      });
      throw error;
    }
  }

  /**
   * Time a synchronous function execution
   */
  timeSync<T>(
    name: string,
    fn: () => T,
    metadata?: Record<string, unknown>
  ): T {
    const start = performance.now();
    try {
      const result = fn();
      const duration = performance.now() - start;
      this.record(name, duration, "ms", { ...metadata, success: true });
      return result;
    } catch (error) {
      const duration = performance.now() - start;
      this.record(name, duration, "ms", {
        ...metadata,
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      });
      throw error;
    }
  }

  /**
   * Record memory usage
   */
  recordMemoryUsage(context: string) {
    if (typeof window !== "undefined") {
      const memory = (performance as PerformanceWithOptionalMemory).memory;
      if (!memory) {
        return;
      }
      this.record(`memory.used.${context}`, memory.usedJSHeapSize, "bytes");
      this.record(`memory.total.${context}`, memory.totalJSHeapSize, "bytes");
      this.record(`memory.limit.${context}`, memory.jsHeapSizeLimit, "bytes");
    }
  }

  /**
   * Record bundle size metrics
   */
  recordBundleSize(bundleName: string, size: number) {
    this.record(`bundle.size.${bundleName}`, size, "bytes");
  }

  /**
   * Record API response time
   */
  recordAPIResponse(
    endpoint: string,
    method: string,
    duration: number,
    status: number
  ) {
    this.record(`api.response.${method}.${endpoint}`, duration, "ms", {
      status,
      success: status >= 200 && status < 300,
    });
  }

  /**
   * Record database query performance
   */
  recordDatabaseQuery(
    operation: string,
    table: string,
    duration: number,
    success: boolean
  ) {
    this.record(`db.query.${operation}.${table}`, duration, "ms", {
      success,
    });
  }

  /**
   * Record AI request performance
   */
  recordAIRequest(
    mode: string,
    provider: string,
    duration: number,
    success: boolean,
    cached: boolean
  ) {
    this.record(`ai.request.${provider}.${mode}`, duration, "ms", {
      success,
      cached,
    });
  }

  /**
   * Get performance statistics
   */
  getStats(timeWindow: number = 300000) {
    // 5 minutes default
    const cutoff = Date.now() - timeWindow;
    const recentMetrics = this.metrics.filter((m) => m.timestamp > cutoff);

    const stats: Record<
      string,
      {
        count: number;
        avg: number;
        min: number;
        max: number;
        p95: number;
        p99: number;
      }
    > = {};

    // Group metrics by name
    const grouped = recentMetrics.reduce((acc, metric) => {
      if (!acc[metric.name]) {
        acc[metric.name] = [];
      }
      acc[metric.name].push(metric.value);
      return acc;
    }, {} as Record<string, number[]>);

    // Calculate statistics for each metric
    Object.entries(grouped).forEach(([name, values]) => {
      values.sort((a, b) => a - b);
      const count = values.length;
      const sum = values.reduce((a, b) => a + b, 0);

      stats[name] = {
        count,
        avg: sum / count,
        min: values[0],
        max: values[count - 1],
        p95: values[Math.floor(count * 0.95)] || 0,
        p99: values[Math.floor(count * 0.99)] || 0,
      };
    });

    return {
      timeWindow,
      totalMetrics: recentMetrics.length,
      stats,
    };
  }

  /**
   * Clear all metrics
   */
  clear() {
    this.metrics = [];
  }

  /**
   * Send metric to monitoring service
   */
  private async sendToMonitoring(metric: PerformanceMetric) {
    try {
      // In a real implementation, this would send to your monitoring service
      // For now, we'll just log structured data that can be picked up by log aggregators
      console.log(
        JSON.stringify({
          type: "performance_metric",
          ...metric,
        })
      );
    } catch (error) {
      // Silently fail to avoid impacting application performance
      console.error("Failed to send metric to monitoring:", error);
    }
  }
}

// Global performance monitor instance
export const performanceMonitor = new PerformanceMonitor();

function isPromiseLike<T>(value: unknown): value is PromiseLike<T> {
  return (
    typeof value === "object" &&
    value !== null &&
    "then" in value &&
    typeof (value as { then: unknown }).then === "function"
  );
}

/**
 * Web Vitals monitoring for client-side performance
 */
export function reportWebVitals(metric: WebVitalsMetric) {
  performanceMonitor.record(
    `webvitals.${metric.name.toLowerCase()}`,
    metric.value,
    "ms",
    {
      id: metric.id,
      rating: metric.rating,
      delta: metric.delta,
      navigationType: metric.navigationType,
    }
  );
}

/**
 * Performance decorator for methods
 */
function getDescriptorTargetName(target: object): string {
  const ctor = (target as { constructor?: { name?: string } }).constructor;
  return ctor?.name ?? "Anonymous";
}

export function Timed(metricName?: string) {
  return function <
    T extends (...args: unknown[]) => unknown | Promise<unknown>
  >(
    target: object,
    propertyKey: string,
    descriptor: TypedPropertyDescriptor<T>
  ) {
    const originalMethod = descriptor.value;
    if (!originalMethod) {
      return descriptor;
    }

    const name = metricName ?? `${getDescriptorTargetName(target)}.${propertyKey}`;

    descriptor.value = function (
      this: unknown,
      ...args: Parameters<T>
    ): ReturnType<T> | Promise<ReturnType<T>> {
      const start = performance.now();

      try {
        const result = originalMethod.apply(this, args);

        if (isPromiseLike(result)) {
          return (result as Promise<ReturnType<T>>)
            .then((value) => {
              performanceMonitor.record(name, performance.now() - start, "ms", {
                success: true,
              });
              return value;
            })
            .catch((error: unknown) => {
              performanceMonitor.record(
                name,
                performance.now() - start,
                "ms",
                {
                  success: false,
                  error: error instanceof Error ? error.message : "Unknown error",
                }
              );
              throw error;
            });
        }

        performanceMonitor.record(name, performance.now() - start, "ms", {
          success: true,
        });
        return result as ReturnType<T>;
      } catch (error) {
        performanceMonitor.record(name, performance.now() - start, "ms", {
          success: false,
          error: error instanceof Error ? error.message : "Unknown error",
        });
        throw error;
      }
    } as T;

    return descriptor;
  };
}

/**
 * Memory monitoring decorator
 */
export function MonitorMemory(context?: string) {
  return function <
    T extends (...args: unknown[]) => unknown | Promise<unknown>
  >(
    target: object,
    propertyKey: string,
    descriptor: TypedPropertyDescriptor<T>
  ) {
    const originalMethod = descriptor.value;
    if (!originalMethod) {
      return descriptor;
    }

    const name = context ?? `${getDescriptorTargetName(target)}.${propertyKey}`;

    descriptor.value = function (
      this: unknown,
      ...args: Parameters<T>
    ): ReturnType<T> | Promise<ReturnType<T>> {
      performanceMonitor.recordMemoryUsage(`before.${name}`);
      const result = originalMethod.apply(this, args);

      if (isPromiseLike(result)) {
        return Promise.resolve(result).finally(() => {
          performanceMonitor.recordMemoryUsage(`after.${name}`);
        }) as Promise<ReturnType<T>>;
      }

      performanceMonitor.recordMemoryUsage(`after.${name}`);
      return result;
    } as T;

    return descriptor;
  };
}

/**
 * Client-side performance utilities
 */
export const ClientPerformance = {
  /**
   * Measure First Contentful Paint
   */
  measureFCP(): Promise<number> {
    return new Promise((resolve) => {
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const fcpEntry = entries.find(
          (entry) => entry.name === "first-contentful-paint"
        );
        if (fcpEntry) {
          resolve(fcpEntry.startTime);
          observer.disconnect();
        }
      }).observe({ entryTypes: ["paint"] });
    });
  },

  /**
   * Measure Largest Contentful Paint
   */
  measureLCP(): Promise<number> {
    return new Promise((resolve) => {
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const lastEntry = entries[entries.length - 1];
        if (lastEntry) {
          resolve(lastEntry.startTime);
          observer.disconnect();
        }
      }).observe({ entryTypes: ["largest-contentful-paint"] });
    });
  },

  /**
   * Measure Cumulative Layout Shift
   */
  measureCLS(): Promise<number> {
    return new Promise((resolve) => {
      let clsValue = 0;
      const observer = new PerformanceObserver((list) => {
        const layoutShifts = list.getEntries() as LayoutShiftEntry[];
        for (const entry of layoutShifts) {
          if (!entry.hadRecentInput) {
            clsValue += entry.value;
          }
        }
        observer.disconnect();
        resolve(clsValue);
      }).observe({ entryTypes: ["layout-shift"] });
    });
  },

  /**
   * Measure resource loading times
   */
  measureResourceTiming() {
    const resources = performance.getEntriesByType(
      "resource"
    ) as PerformanceResourceTiming[];

    resources.forEach((resource) => {
      performanceMonitor.record(
        `resource.${resource.initiatorType}`,
        resource.duration,
        "ms",
        {
          name: resource.name,
          size: resource.transferSize,
          cached: resource.transferSize === 0,
        }
      );
    });
  },
};
