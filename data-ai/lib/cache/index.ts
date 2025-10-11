import { cache } from "react";
import { unstable_cache } from "next/cache";
import { AIResponseCache } from "../ai/cache";

/**
 * Cache configuration for different data types
 */
export const CACHE_CONFIG = {
  // Database queries
  DATABASE: {
    PROJECTS: 300, // 5 minutes
    WIDGETS: 180, // 3 minutes
    DATA_SOURCES: 300, // 5 minutes
    MESSAGES: 60, // 1 minute
    USER_PROFILE: 900, // 15 minutes
  },
  // API responses
  API: {
    AI_RESPONSES: 300, // 5 minutes
    FILE_UPLOADS: 60, // 1 minute
    HEALTH_CHECKS: 30, // 30 seconds
  },
  // Static content
  STATIC: {
    IMAGES: 86400, // 24 hours
    ASSETS: 31536000, // 1 year
  },
} as const;

/**
 * Enhanced cache utility with React cache and Next.js unstable_cache
 */
export class CacheManager {
  /**
   * Cache database queries using React cache for request deduplication
   */
  static createDatabaseCache<T extends any[], R>(
    fn: (...args: T) => Promise<R>,
    keyPrefix: string,
    ttl: number = CACHE_CONFIG.DATABASE.PROJECTS
  ) {
    // Use React cache for request-level deduplication
    const cachedFn = cache(fn);

    // Wrap with unstable_cache for persistent caching across requests
    return unstable_cache(cachedFn, [keyPrefix], {
      revalidate: ttl,
      tags: [keyPrefix],
    });
  }

  /**
   * Cache API responses with custom TTL
   */
  static createAPICache<T extends any[], R>(
    fn: (...args: T) => Promise<R>,
    keyPrefix: string,
    ttl: number = CACHE_CONFIG.API.AI_RESPONSES
  ) {
    return unstable_cache(fn, [keyPrefix], {
      revalidate: ttl,
      tags: [keyPrefix, "api"],
    });
  }

  /**
   * Invalidate cache by tags
   */
  static async invalidateByTags(tags: string[]) {
    const { revalidateTag } = await import("next/cache");
    tags.forEach((tag) => revalidateTag(tag));
  }

  /**
   * Invalidate cache by path
   */
  static async invalidateByPath(path: string) {
    const { revalidatePath } = await import("next/cache");
    revalidatePath(path);
  }

  /**
   * Create a memoized function for expensive computations
   */
  static memoize<T extends any[], R>(
    fn: (...args: T) => R,
    keyFn?: (...args: T) => string
  ): (...args: T) => R {
    const cache = new Map<string, R>();

    return (...args: T): R => {
      const key = keyFn ? keyFn(...args) : JSON.stringify(args);

      if (cache.has(key)) {
        return cache.get(key)!;
      }

      const result = fn(...args);
      cache.set(key, result);

      // Cleanup old entries if cache gets too large
      if (cache.size > 1000) {
        const firstKey = cache.keys().next().value;
        cache.delete(firstKey);
      }

      return result;
    };
  }

  /**
   * Cache with automatic cleanup
   */
  static createTimedCache<K, V>(ttl: number = 300000) {
    const cache = new Map<K, { value: V; expires: number }>();

    const cleanup = () => {
      const now = Date.now();
      for (const [key, entry] of cache.entries()) {
        if (now > entry.expires) {
          cache.delete(key);
        }
      }
    };

    // Cleanup every 5 minutes
    const cleanupInterval = setInterval(cleanup, 300000);

    return {
      get(key: K): V | undefined {
        const entry = cache.get(key);
        if (!entry) return undefined;

        if (Date.now() > entry.expires) {
          cache.delete(key);
          return undefined;
        }

        return entry.value;
      },

      set(key: K, value: V): void {
        cache.set(key, {
          value,
          expires: Date.now() + ttl,
        });
      },

      delete(key: K): boolean {
        return cache.delete(key);
      },

      clear(): void {
        cache.clear();
      },

      size(): number {
        cleanup(); // Clean before returning size
        return cache.size;
      },

      destroy(): void {
        clearInterval(cleanupInterval);
        cache.clear();
      },
    };
  }

  /**
   * Get cache statistics
   */
  static getStats() {
    return {
      ai: AIResponseCache.getStats(),
      timestamp: new Date().toISOString(),
    };
  }
}

/**
 * Pre-configured cache instances for common use cases
 */
export const DatabaseCache = {
  projects: CacheManager.createDatabaseCache,
  widgets: CacheManager.createDatabaseCache,
  dataSources: CacheManager.createDatabaseCache,
  messages: CacheManager.createDatabaseCache,
};

export const APICache = {
  ai: CacheManager.createAPICache,
  uploads: CacheManager.createAPICache,
  health: CacheManager.createAPICache,
};

/**
 * Cache decorators for repository methods
 */
export function Cached(ttl: number = 300) {
  return function (
    target: any,
    propertyKey: string,
    descriptor: PropertyDescriptor
  ) {
    const originalMethod = descriptor.value;
    const cacheKey = `${target.constructor.name}.${propertyKey}`;

    descriptor.value = CacheManager.createDatabaseCache(
      originalMethod,
      cacheKey,
      ttl
    );

    return descriptor;
  };
}

/**
 * Cache invalidation helpers
 */
export const CacheInvalidation = {
  async project(projectId: string) {
    await CacheManager.invalidateByTags([
      `project-${projectId}`,
      "projects",
      "widgets",
      "dataSources",
      "messages",
    ]);

    // Also invalidate AI cache
    AIResponseCache.invalidateProject(projectId);
  },

  async widget(projectId: string, widgetId?: string) {
    await CacheManager.invalidateByTags([`project-${projectId}`, "widgets"]);

    AIResponseCache.invalidateOnWidgetChange(projectId, widgetId);
  },

  async dataSource(projectId: string, dataSourceId?: string) {
    await CacheManager.invalidateByTags([
      `project-${projectId}`,
      "dataSources",
    ]);

    AIResponseCache.invalidateOnDataSourceChange(projectId, dataSourceId);
  },

  async user(userId: string) {
    await CacheManager.invalidateByTags([`user-${userId}`, "projects"]);
  },

  async all() {
    await CacheManager.invalidateByTags([
      "projects",
      "widgets",
      "dataSources",
      "messages",
      "api",
    ]);

    AIResponseCache.clear();
  },
};
