import { AIRequest, AIResponse } from './types';

interface CacheEntry {
  response: AIResponse;
  timestamp: number;
  expiresAt: number;
}

export class AIResponseCache {
  private static cache = new Map<string, CacheEntry>();
  private static readonly DEFAULT_TTL = 5 * 60 * 1000; // 5 minutes
  private static readonly MAX_CACHE_SIZE = 100;

  /**
   * Generate cache key from AI request
   */
  private static generateKey(request: AIRequest): string {
    const keyData = {
      mode: request.mode,
      query: request.query.toLowerCase().trim(),
      projectId: request.projectId,
      // Include relevant context for cache key
      dataSourcesCount: request.context?.dataSources?.length || 0,
      hasCurrentWidgets: (request.context?.currentWidgets?.length || 0) > 0,
    };

    return JSON.stringify(keyData);
  }

  /**
   * Get cached response if available and not expired
   */
  static get(request: AIRequest): AIResponse | null {
    const key = this.generateKey(request);
    const entry = this.cache.get(key);

    if (!entry) {
      return null;
    }

    // Check if expired
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    console.log('Cache hit for AI request');
    return entry.response;
  }

  /**
   * Store response in cache
   */
  static set(request: AIRequest, response: AIResponse, ttl: number = this.DEFAULT_TTL): void {
    const key = this.generateKey(request);
    const now = Date.now();

    // Clean up expired entries if cache is getting full
    if (this.cache.size >= this.MAX_CACHE_SIZE) {
      this.cleanup();
    }

    // If still at max size after cleanup, remove oldest entry
    if (this.cache.size >= this.MAX_CACHE_SIZE) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey) {
        this.cache.delete(oldestKey);
      }
    }

    const entry: CacheEntry = {
      response,
      timestamp: now,
      expiresAt: now + ttl,
    };

    this.cache.set(key, entry);
    console.log(`Cached AI response for ${ttl}ms`);
  }

  /**
   * Clear expired entries from cache
   */
  static cleanup(): void {
    const now = Date.now();
    let removedCount = 0;

    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.expiresAt) {
        this.cache.delete(key);
        removedCount++;
      }
    }

    if (removedCount > 0) {
      console.log(`Cleaned up ${removedCount} expired cache entries`);
    }
  }

  /**
   * Clear all cache entries
   */
  static clear(): void {
    const size = this.cache.size;
    this.cache.clear();
    console.log(`Cleared ${size} cache entries`);
  }

  /**
   * Get cache statistics
   */
  static getStats(): {
    size: number;
    maxSize: number;
    entries: Array<{
      key: string;
      timestamp: number;
      expiresAt: number;
      expired: boolean;
    }>;
  } {
    const now = Date.now();
    const entries = Array.from(this.cache.entries()).map(([key, entry]) => ({
      key,
      timestamp: entry.timestamp,
      expiresAt: entry.expiresAt,
      expired: now > entry.expiresAt,
    }));

    return {
      size: this.cache.size,
      maxSize: this.MAX_CACHE_SIZE,
      entries,
    };
  }

  /**
   * Invalidate cache entries for a specific project
   */
  static invalidateProject(projectId: string): void {
    let removedCount = 0;

    for (const [key, entry] of this.cache.entries()) {
      try {
        const keyData = JSON.parse(key);
        if (keyData.projectId === projectId) {
          this.cache.delete(key);
          removedCount++;
        }
      } catch (error) {
        // Invalid key format, remove it
        this.cache.delete(key);
        removedCount++;
      }
    }

    if (removedCount > 0) {
      console.log(`Invalidated ${removedCount} cache entries for project ${projectId}`);
    }
  }
}