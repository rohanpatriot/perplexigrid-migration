/**
 * Monitoring and logging utilities for production
 */

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  context?: LogContext;
  userId?: string;
  requestId?: string;
  error?: Error;
}

export interface MetricEntry {
  name: string;
  value: number;
  timestamp: string;
  tags?: Record<string, string>;
}

type LogContext = Record<string, unknown>;

export class Logger {
  private static readonly LOG_LEVEL = process.env.LOG_LEVEL 
    ? LogLevel[process.env.LOG_LEVEL as keyof typeof LogLevel] 
    : LogLevel.INFO;

  private static formatLog(entry: LogEntry): string {
    const { timestamp, level, message, context, userId, requestId, error } = entry;
    
    const logData = {
      timestamp,
      level: LogLevel[level],
      message,
      ...(userId && { userId }),
      ...(requestId && { requestId }),
      ...(context && { context }),
      ...(error && { 
        error: {
          name: error.name,
          message: error.message,
          stack: error.stack,
        }
      }),
    };

    return JSON.stringify(logData);
  }

  private static shouldLog(level: LogLevel): boolean {
    return level >= this.LOG_LEVEL;
  }

  static debug(message: string, context?: LogContext, userId?: string, requestId?: string): void {
    if (!this.shouldLog(LogLevel.DEBUG)) return;

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: LogLevel.DEBUG,
      message,
      context,
      userId,
      requestId,
    };

    console.debug(this.formatLog(entry));
  }

  static info(message: string, context?: LogContext, userId?: string, requestId?: string): void {
    if (!this.shouldLog(LogLevel.INFO)) return;

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: LogLevel.INFO,
      message,
      context,
      userId,
      requestId,
    };

    console.info(this.formatLog(entry));
  }

  static warn(message: string, context?: LogContext, userId?: string, requestId?: string): void {
    if (!this.shouldLog(LogLevel.WARN)) return;

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: LogLevel.WARN,
      message,
      context,
      userId,
      requestId,
    };

    console.warn(this.formatLog(entry));
  }

  static error(message: string, error?: Error, context?: LogContext, userId?: string, requestId?: string): void {
    if (!this.shouldLog(LogLevel.ERROR)) return;

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: LogLevel.ERROR,
      message,
      context,
      userId,
      requestId,
      error,
    };

    console.error(this.formatLog(entry));
  }
}

export class Metrics {
  private static metrics: MetricEntry[] = [];
  private static readonly MAX_METRICS = 1000;

  static record(name: string, value: number, tags?: Record<string, string>): void {
    const entry: MetricEntry = {
      name,
      value,
      timestamp: new Date().toISOString(),
      tags,
    };

    this.metrics.push(entry);

    // Keep only recent metrics
    if (this.metrics.length > this.MAX_METRICS) {
      this.metrics = this.metrics.slice(-this.MAX_METRICS);
    }

    // Log important metrics
    if (this.isImportantMetric(name)) {
      Logger.info(
        `Metric recorded: ${name}=${value}`,
        tags ? { tags } : undefined
      );
    }
  }

  private static isImportantMetric(name: string): boolean {
    const importantMetrics = [
      'ai.request.duration',
      'ai.request.error',
      'api.request.error',
      'rate_limit.exceeded',
    ];
    return importantMetrics.some(metric => name.startsWith(metric));
  }

  static increment(name: string, tags?: Record<string, string>): void {
    this.record(name, 1, tags);
  }

  static timing(name: string, duration: number, tags?: Record<string, string>): void {
    this.record(`${name}.duration`, duration, tags);
  }

  static gauge(name: string, value: number, tags?: Record<string, string>): void {
    this.record(`${name}.gauge`, value, tags);
  }

  static getMetrics(since?: Date): MetricEntry[] {
    if (!since) return [...this.metrics];

    const sinceTime = since.toISOString();
    return this.metrics.filter(metric => metric.timestamp >= sinceTime);
  }

  static getMetricsSummary(name: string, since?: Date): {
    count: number;
    sum: number;
    avg: number;
    min: number;
    max: number;
  } {
    const metrics = this.getMetrics(since).filter(m => m.name === name);
    
    if (metrics.length === 0) {
      return { count: 0, sum: 0, avg: 0, min: 0, max: 0 };
    }

    const values = metrics.map(m => m.value);
    const sum = values.reduce((a, b) => a + b, 0);
    
    return {
      count: metrics.length,
      sum,
      avg: sum / metrics.length,
      min: Math.min(...values),
      max: Math.max(...values),
    };
  }

  static clear(): void {
    this.metrics = [];
  }
}

export class PerformanceMonitor {
  private static timers = new Map<string, number>();

  static start(name: string): void {
    this.timers.set(name, Date.now());
  }

  static end(name: string, tags?: Record<string, string>): number {
    const startTime = this.timers.get(name);
    if (!startTime) {
      Logger.warn(`Performance timer '${name}' was not started`);
      return 0;
    }

    const duration = Date.now() - startTime;
    this.timers.delete(name);

    Metrics.timing(name, duration, tags);
    return duration;
  }

  static measure<T>(name: string, fn: () => T, tags?: Record<string, string>): T {
    this.start(name);
    try {
      const result = fn();
      this.end(name, tags);
      return result;
    } catch (error) {
      this.end(name, { ...tags, error: 'true' });
      throw error;
    }
  }

  static async measureAsync<T>(
    name: string, 
    fn: () => Promise<T>, 
    tags?: Record<string, string>
  ): Promise<T> {
    this.start(name);
    try {
      const result = await fn();
      this.end(name, tags);
      return result;
    } catch (error) {
      this.end(name, { ...tags, error: 'true' });
      throw error;
    }
  }
}

export class HealthChecker {
  private static checks = new Map<string, () => Promise<boolean>>();

  static registerCheck(name: string, check: () => Promise<boolean>): void {
    this.checks.set(name, check);
  }

  static async runChecks(): Promise<{
    status: 'healthy' | 'degraded' | 'unhealthy';
    checks: Record<string, { status: 'pass' | 'fail'; duration: number; error?: string }>;
    timestamp: string;
  }> {
    const results: Record<string, { status: 'pass' | 'fail'; duration: number; error?: string }> = {};
    let passCount = 0;

    for (const [name, check] of this.checks.entries()) {
      const startTime = Date.now();
      try {
        const passed = await Promise.race([
          check(),
          new Promise<boolean>((_, reject) => 
            setTimeout(() => reject(new Error('Health check timeout')), 5000)
          )
        ]);

        const duration = Date.now() - startTime;
        results[name] = { 
          status: passed ? 'pass' : 'fail', 
          duration 
        };
        
        if (passed) passCount++;
      } catch (error) {
        const duration = Date.now() - startTime;
        results[name] = { 
          status: 'fail', 
          duration,
          error: error instanceof Error ? error.message : 'Unknown error'
        };
      }
    }

    const totalChecks = this.checks.size;
    let status: 'healthy' | 'degraded' | 'unhealthy';

    if (passCount === totalChecks) {
      status = 'healthy';
    } else if (passCount > 0) {
      status = 'degraded';
    } else {
      status = 'unhealthy';
    }

    return {
      status,
      checks: results,
      timestamp: new Date().toISOString(),
    };
  }
}

// Register default health checks
HealthChecker.registerCheck('database', async () => {
  try {
    // Simple database connectivity check
    const { prisma } = await import('./db');
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch (error) {
    Logger.error('Database health check failed', error instanceof Error ? error : undefined);
    return false;
  }
});

HealthChecker.registerCheck('ai_services', async () => {
  try {
    // Check if AI services are configured
    const hasPerplexityKey = !!process.env.PERPLEXITY_API_KEY;
    const hasGoogleCredentials = !!process.env.GOOGLE_APPLICATION_CREDENTIALS || !!process.env.GOOGLE_CLOUD_PROJECT_ID;
    
    return hasPerplexityKey || hasGoogleCredentials;
  } catch (error) {
    Logger.error('AI services health check failed', error instanceof Error ? error : undefined);
    return false;
  }
});

/**
 * Request context for tracking requests across the application
 */
interface RequestContextEntry {
  requestId: string;
  userId?: string;
  startTime: number;
  metadata: LogContext;
}

export class RequestContext {
  private static contexts = new Map<string, RequestContextEntry>();

  static create(requestId: string, userId?: string, metadata: LogContext = {}): void {
    this.contexts.set(requestId, {
      requestId,
      userId,
      startTime: Date.now(),
      metadata,
    });
  }

  static get(requestId: string): RequestContextEntry | undefined {
    return this.contexts.get(requestId);
  }

  static update(requestId: string, metadata: LogContext): void {
    const context = this.contexts.get(requestId);
    if (context) {
      context.metadata = { ...context.metadata, ...metadata };
    }
  }

  static end(requestId: string): void {
    const context = this.contexts.get(requestId);
    if (context) {
      const duration = Date.now() - context.startTime;
      Metrics.timing('request.duration', duration, {
        userId: context.userId || 'anonymous',
      });
      this.contexts.delete(requestId);
    }
  }

  static cleanup(): void {
    const now = Date.now();
    const maxAge = 60 * 60 * 1000; // 1 hour

    for (const [requestId, context] of this.contexts.entries()) {
      if (now - context.startTime > maxAge) {
        this.contexts.delete(requestId);
      }
    }
  }
}

// Cleanup old request contexts periodically
if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    RequestContext.cleanup();
  }, 5 * 60 * 1000); // Every 5 minutes
}
