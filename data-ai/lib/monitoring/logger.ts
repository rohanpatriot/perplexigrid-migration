/**
 * Structured logging system for production monitoring
 */

export type LogLevel = "debug" | "info" | "warn" | "error" | "fatal";

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  service: string;
  version?: string;
  environment: string;
  context?: LogContext;
  error?: {
    name: string;
    message: string;
    stack?: string;
  };
  performance?: {
    duration: number;
    operation: string;
  };
  user?: {
    id: string;
    email?: string;
  };
  request?: {
    id: string;
    method: string;
    url: string;
    userAgent?: string;
    ip?: string;
  };
  trace?: {
    traceId: string;
    spanId: string;
  };
}

type LogContext = Record<string, unknown>;

class StructuredLogger {
  private serviceName: string;
  private version: string;
  private environment: string;

  constructor(
    serviceName: string = "data-ai",
    version: string = process.env.npm_package_version || "unknown",
    environment: string = process.env.NODE_ENV || "development"
  ) {
    this.serviceName = serviceName;
    this.version = version;
    this.environment = environment;
  }

  /**
   * Create a base log entry with common fields
   */
  private createBaseEntry(level: LogLevel, message: string): LogEntry {
    return {
      timestamp: new Date().toISOString(),
      level,
      message,
      service: this.serviceName,
      version: this.version,
      environment: this.environment,
    };
  }

  /**
   * Log debug message
   */
  debug(message: string, context?: LogContext): void {
    if (this.environment === "production") return; // Skip debug logs in production

    const entry = this.createBaseEntry("debug", message);
    if (context) entry.context = context;

    this.output(entry);
  }

  /**
   * Log info message
   */
  info(message: string, context?: LogContext): void {
    const entry = this.createBaseEntry("info", message);
    if (context) entry.context = context;

    this.output(entry);
  }

  /**
   * Log warning message
   */
  warn(message: string, context?: LogContext): void {
    const entry = this.createBaseEntry("warn", message);
    if (context) entry.context = context;

    this.output(entry);
  }

  /**
   * Log error message
   */
  error(message: string, error?: Error, context?: LogContext): void {
    const entry = this.createBaseEntry("error", message);

    if (error) {
      entry.error = {
        name: error.name,
        message: error.message,
        stack: error.stack,
      };
    }

    if (context) entry.context = context;

    this.output(entry);
  }

  /**
   * Log fatal error message
   */
  fatal(message: string, error?: Error, context?: LogContext): void {
    const entry = this.createBaseEntry("fatal", message);

    if (error) {
      entry.error = {
        name: error.name,
        message: error.message,
        stack: error.stack,
      };
    }

    if (context) entry.context = context;

    this.output(entry);
  }

  /**
   * Log performance metrics
   */
  performance(
    operation: string,
    duration: number,
    context?: LogContext
  ): void {
    const entry = this.createBaseEntry("info", `Performance: ${operation}`);
    entry.performance = { operation, duration };
    if (context) entry.context = context;

    this.output(entry);
  }

  /**
   * Log user action
   */
  userAction(
    action: string,
    userId: string,
    userEmail?: string,
    context?: LogContext
  ): void {
    const entry = this.createBaseEntry("info", `User action: ${action}`);
    entry.user = { id: userId, email: userEmail };
    if (context) entry.context = context;

    this.output(entry);
  }

  /**
   * Log API request
   */
  apiRequest(
    method: string,
    url: string,
    statusCode: number,
    duration: number,
    context?: LogContext
  ): void {
    const level: LogLevel =
      statusCode >= 500 ? "error" : statusCode >= 400 ? "warn" : "info";
    const entry = this.createBaseEntry(
      level,
      `API ${method} ${url} - ${statusCode}`
    );

    entry.request = { id: this.generateRequestId(), method, url };
    entry.performance = { operation: "api_request", duration };
    if (context) entry.context = { ...context, statusCode };

    this.output(entry);
  }

  /**
   * Log database operation
   */
  database(
    operation: string,
    table: string,
    duration: number,
    success: boolean,
    context?: LogContext
  ): void {
    const level: LogLevel = success ? "info" : "error";
    const entry = this.createBaseEntry(
      level,
      `Database ${operation} on ${table}`
    );

    entry.performance = { operation: `db_${operation}`, duration };
    if (context) entry.context = { ...context, table, success };

    this.output(entry);
  }

  /**
   * Log AI operation
   */
  aiOperation(
    provider: string,
    mode: string,
    duration: number,
    success: boolean,
    cached: boolean,
    context?: LogContext
  ): void {
    const level: LogLevel = success ? "info" : "error";
    const entry = this.createBaseEntry(level, `AI ${provider} ${mode} request`);

    entry.performance = { operation: `ai_${provider}`, duration };
    if (context) entry.context = { ...context, mode, success, cached };

    this.output(entry);
  }

  /**
   * Create a child logger with additional context
   */
  child(context: LogContext): ChildLogger {
    return new ChildLogger(this, context);
  }

  /**
   * Output log entry
   */
  private output(entry: LogEntry): void {
    if (this.environment === "development") {
      // Pretty print for development
      this.prettyPrint(entry);
    } else {
      // JSON output for production (log aggregators)
      console.log(JSON.stringify(entry));
    }
  }

  /**
   * Pretty print log entry for development
   */
  private prettyPrint(entry: LogEntry): void {
    const colors = {
      debug: "\x1b[36m", // Cyan
      info: "\x1b[32m", // Green
      warn: "\x1b[33m", // Yellow
      error: "\x1b[31m", // Red
      fatal: "\x1b[35m", // Magenta
    };

    const reset = "\x1b[0m";
    const color = colors[entry.level] || "";

    const timestamp = new Date(entry.timestamp).toLocaleTimeString();
    const level = entry.level.toUpperCase().padEnd(5);

    console.log(`${color}[${timestamp}] ${level}${reset} ${entry.message}`);

    if (entry.context && Object.keys(entry.context).length > 0) {
      console.log("  Context:", entry.context);
    }

    if (entry.error) {
      console.log("  Error:", entry.error.name, "-", entry.error.message);
      if (entry.error.stack) {
        console.log("  Stack:", entry.error.stack);
      }
    }

    if (entry.performance) {
      console.log(
        `  Performance: ${entry.performance.operation} took ${entry.performance.duration}ms`
      );
    }
  }

  /**
   * Generate unique request ID
   */
  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

/**
 * Child logger with inherited context
 */
class ChildLogger {
  constructor(
    private parent: StructuredLogger,
    private inheritedContext: LogContext
  ) {}

  debug(message: string, context?: LogContext): void {
    this.parent.debug(message, { ...this.inheritedContext, ...context });
  }

  info(message: string, context?: LogContext): void {
    this.parent.info(message, { ...this.inheritedContext, ...context });
  }

  warn(message: string, context?: LogContext): void {
    this.parent.warn(message, { ...this.inheritedContext, ...context });
  }

  error(message: string, error?: Error, context?: LogContext): void {
    this.parent.error(message, error, { ...this.inheritedContext, ...context });
  }

  fatal(message: string, error?: Error, context?: LogContext): void {
    this.parent.fatal(message, error, { ...this.inheritedContext, ...context });
  }
}

// Global logger instance
export const logger = new StructuredLogger();

type HeaderRecord = Record<string, string | string[] | undefined>;

interface LoggingRequest {
  method?: string;
  url?: string;
  headers?: HeaderRecord;
  ip?: string;
  connection?: { remoteAddress?: string };
  requestId?: string;
}

type ResponseEnd = (...args: unknown[]) => void;

interface LoggingResponse {
  statusCode: number;
  end: ResponseEnd;
}

type NextMiddleware = () => void;

function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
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

function getTargetConstructorName(target: object): string {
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

/**
 * Logging middleware for API routes
 */
export function createLoggingMiddleware() {
  return (req: LoggingRequest, res: LoggingResponse, next: NextMiddleware) => {
    const start = Date.now();
    const requestId = generateRequestId();

    req.requestId = requestId;

    const userAgent = extractHeader(req.headers, "user-agent");
    const ip = req.ip ?? req.connection?.remoteAddress;

    logger.info("API request started", {
      requestId,
      method: req.method,
      url: req.url,
      userAgent,
      ip,
    });

    const originalEnd = res.end.bind(res) as ResponseEnd;
    res.end = ((...args: Parameters<ResponseEnd>) => {
      const duration = Date.now() - start;

      logger.apiRequest(req.method ?? "UNKNOWN", req.url ?? "UNKNOWN", res.statusCode, duration, {
        requestId,
        userAgent,
        ip,
      });

      originalEnd(...args);
    }) as ResponseEnd;

    next();
  };
}

/**
 * Performance logging decorator
 */
export function LogPerformance(operation: string) {
  return function <T extends (...args: unknown[]) => unknown | Promise<unknown>>(
    target: object,
    propertyKey: string,
    descriptor: TypedPropertyDescriptor<T>
  ) {
    const originalMethod = descriptor.value;
    if (!originalMethod) {
      return descriptor;
    }

    const className = getTargetConstructorName(target);

    descriptor.value = function (
      this: unknown,
      ...args: Parameters<T>
    ): ReturnType<T> | Promise<ReturnType<T>> {
      const start = Date.now();
      const context: LogContext = {
        className,
        methodName: propertyKey,
      };

      try {
        const result = originalMethod.apply(this, args);

        if (isPromiseLike(result)) {
          return Promise.resolve(result)
            .then((value) => {
              logger.performance(operation, Date.now() - start, context);
              return value as ReturnType<T>;
            })
            .catch((error) => {
              logger.error(`${operation} failed`, ensureError(error), {
                ...context,
                duration: Date.now() - start,
              });
              throw error;
            }) as Promise<ReturnType<T>>;
        }

        logger.performance(operation, Date.now() - start, context);
        return result as ReturnType<T>;
      } catch (error) {
        logger.error(`${operation} failed`, ensureError(error), {
          ...context,
          duration: Date.now() - start,
        });
        throw error;
      }
    } as T;

    return descriptor;
  };
}

/**
 * User action logging decorator
 */
export function LogUserAction(action: string) {
  return function <T extends (...args: unknown[]) => unknown | Promise<unknown>>(
    target: object,
    propertyKey: string,
    descriptor: TypedPropertyDescriptor<T>
  ) {
    const originalMethod = descriptor.value;
    if (!originalMethod) {
      return descriptor;
    }

    const className = getTargetConstructorName(target);

    descriptor.value = function (
      this: { userId?: string; userEmail?: string } | unknown,
      ...args: Parameters<T>
    ): ReturnType<T> | Promise<ReturnType<T>> {
      const contextArg = args[0] as Partial<{ userId: string; userEmail?: string }> | undefined;
      const scopedThis = this as Partial<{ userId: string; userEmail?: string }> | undefined;
      const userId = contextArg?.userId ?? scopedThis?.userId ?? "unknown";
      const userEmail = contextArg?.userEmail ?? scopedThis?.userEmail;

      logger.userAction(action, userId, userEmail, {
        className,
        methodName: propertyKey,
      });

      return originalMethod.apply(this as unknown, args);
    } as T;

    return descriptor;
  };
}

/**
 * Setup global logging handlers
 */
export function setupGlobalLogging(): void {
  // Log unhandled promise rejections
  process.on("unhandledRejection", (reason, promise) => {
    logger.fatal("Unhandled Promise Rejection", new Error(String(reason)), {
      promise: promise.toString(),
    });
  });

  // Log uncaught exceptions
  process.on("uncaughtException", (error) => {
    logger.fatal("Uncaught Exception", error);

    // Graceful shutdown in production
    if (process.env.NODE_ENV === "production") {
      setTimeout(() => process.exit(1), 1000);
    }
  });

  // Log process warnings
  process.on("warning", (warning) => {
    logger.warn("Process Warning", {
      name: warning.name,
      message: warning.message,
      stack: warning.stack,
    });
  });

  // Log process exit
  process.on("exit", (code) => {
    logger.info("Process exiting", { exitCode: code });
  });

  // Log SIGTERM/SIGINT for graceful shutdown
  process.on("SIGTERM", () => {
    logger.info("Received SIGTERM, shutting down gracefully");
  });

  process.on("SIGINT", () => {
    logger.info("Received SIGINT, shutting down gracefully");
  });
}
