/**
 * Rate limiting utilities for AI endpoints
 */

interface RateLimitEntry {
  count: number;
  resetTime: number;
  lastRequest: number;
}

interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
}

export class RateLimiter {
  private static store = new Map<string, RateLimitEntry>();
  private static readonly DEFAULT_CONFIG: RateLimitConfig = {
    maxRequests: 10,
    windowMs: 60 * 1000, // 1 minute
    skipSuccessfulRequests: false,
    skipFailedRequests: false,
  };

  /**
   * Check if request is within rate limit
   */
  static checkLimit(
    identifier: string,
    config: Partial<RateLimitConfig> = {}
  ): {
    allowed: boolean;
    remaining: number;
    resetTime: number;
    retryAfter?: number;
  } {
    const finalConfig = { ...this.DEFAULT_CONFIG, ...config };
    const now = Date.now();
    const windowStart = now - finalConfig.windowMs;

    // Clean up expired entries
    this.cleanup();

    let entry = this.store.get(identifier);

    // Create new entry if doesn't exist or window has passed
    if (!entry || entry.resetTime <= now) {
      entry = {
        count: 0,
        resetTime: now + finalConfig.windowMs,
        lastRequest: now,
      };
    }

    // Check if within rate limit
    if (entry.count >= finalConfig.maxRequests) {
      const retryAfter = Math.ceil((entry.resetTime - now) / 1000);
      return {
        allowed: false,
        remaining: 0,
        resetTime: entry.resetTime,
        retryAfter,
      };
    }

    // Increment counter and update entry
    entry.count++;
    entry.lastRequest = now;
    this.store.set(identifier, entry);

    return {
      allowed: true,
      remaining: finalConfig.maxRequests - entry.count,
      resetTime: entry.resetTime,
    };
  }

  /**
   * Record a request (for post-processing rate limiting)
   */
  static recordRequest(
    identifier: string,
    success: boolean,
    config: Partial<RateLimitConfig> = {}
  ): void {
    const finalConfig = { ...this.DEFAULT_CONFIG, ...config };

    // Skip recording based on config
    if (success && finalConfig.skipSuccessfulRequests) return;
    if (!success && finalConfig.skipFailedRequests) return;

    // This is handled in checkLimit for pre-request limiting
    // This method is for post-request recording if needed
  }

  /**
   * Get current rate limit status
   */
  static getStatus(identifier: string): {
    count: number;
    remaining: number;
    resetTime: number;
  } | null {
    const entry = this.store.get(identifier);
    if (!entry) return null;

    const now = Date.now();
    if (entry.resetTime <= now) {
      this.store.delete(identifier);
      return null;
    }

    return {
      count: entry.count,
      remaining: Math.max(0, this.DEFAULT_CONFIG.maxRequests - entry.count),
      resetTime: entry.resetTime,
    };
  }

  /**
   * Reset rate limit for identifier
   */
  static reset(identifier: string): void {
    this.store.delete(identifier);
  }

  /**
   * Clean up expired entries
   */
  private static cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of this.store.entries()) {
      if (entry.resetTime <= now) {
        this.store.delete(key);
      }
    }
  }

  /**
   * Get rate limiter statistics
   */
  static getStats(): {
    totalEntries: number;
    activeEntries: number;
    expiredEntries: number;
  } {
    const now = Date.now();
    let activeEntries = 0;
    let expiredEntries = 0;

    for (const entry of this.store.values()) {
      if (entry.resetTime > now) {
        activeEntries++;
      } else {
        expiredEntries++;
      }
    }

    return {
      totalEntries: this.store.size,
      activeEntries,
      expiredEntries,
    };
  }
}

/**
 * Rate limiting configurations for different endpoints
 */
export const RATE_LIMIT_CONFIGS = {
  // AI endpoints - more restrictive
  ai: {
    maxRequests: 10,
    windowMs: 60 * 1000, // 1 minute
  },

  // Heavy AI operations (f1 mode with web search)
  aiHeavy: {
    maxRequests: 5,
    windowMs: 60 * 1000, // 1 minute
  },

  // Light AI operations (l1 mode)
  aiLight: {
    maxRequests: 20,
    windowMs: 60 * 1000, // 1 minute
  },

  // API endpoints - less restrictive
  api: {
    maxRequests: 100,
    windowMs: 60 * 1000, // 1 minute
  },

  // File uploads - very restrictive
  upload: {
    maxRequests: 5,
    windowMs: 60 * 1000, // 1 minute
  },
} as const;

/**
 * Simple rate limiting function for API routes
 * @param identifier - Unique identifier for the rate limit (e.g., "upload:userId")
 * @param maxRequests - Maximum number of requests allowed
 * @param windowMs - Time window in milliseconds
 * @returns Rate limit result
 */
export async function rateLimit(
  identifier: string,
  maxRequests: number,
  windowMs: number
): Promise<{
  success: boolean;
  remaining: number;
  resetTime: number;
  retryAfter?: number;
}> {
  const result = RateLimiter.checkLimit(identifier, {
    maxRequests,
    windowMs,
  });

  return {
    success: result.allowed,
    remaining: result.remaining,
    resetTime: result.resetTime,
    retryAfter: result.retryAfter,
  };
}

/**
 * Generate rate limit identifier from request
 */
export function getRateLimitIdentifier(
  userId: string,
  endpoint: string,
  additionalKey?: string
): string {
  const parts = [userId, endpoint];
  if (additionalKey) {
    parts.push(additionalKey);
  }
  return parts.join(":");
}

/**
 * Rate limit middleware for API routes
 */
export function withRateLimit(
  config: Partial<RateLimitConfig> = {},
  getIdentifier: (request: Request) => string | Promise<string>
) {
  return async function rateLimitMiddleware(
    request: Request,
    handler: (request: Request) => Promise<Response>
  ): Promise<Response> {
    try {
      const identifier = await getIdentifier(request);
      const result = RateLimiter.checkLimit(identifier, config);

      // Add rate limit headers
      const headers = new Headers();
      headers.set("X-RateLimit-Limit", config.maxRequests?.toString() || "10");
      headers.set("X-RateLimit-Remaining", result.remaining.toString());
      headers.set(
        "X-RateLimit-Reset",
        Math.ceil(result.resetTime / 1000).toString()
      );

      if (!result.allowed) {
        headers.set("Retry-After", result.retryAfter?.toString() || "60");

        return new Response(
          JSON.stringify({
            error: "Rate limit exceeded",
            retryAfter: result.retryAfter,
            resetTime: result.resetTime,
          }),
          {
            status: 429,
            headers: {
              "Content-Type": "application/json",
              ...Object.fromEntries(headers.entries()),
            },
          }
        );
      }

      // Execute handler
      const response = await handler(request);

      // Add rate limit headers to successful response
      for (const [key, value] of headers.entries()) {
        response.headers.set(key, value);
      }

      return response;
    } catch (error) {
      console.error("Rate limit middleware error:", error);
      // Continue without rate limiting if there's an error
      return handler(request);
    }
  };
}
