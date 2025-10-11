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
      // Enhanced fingerprinting for better cache invalidation
      dataSourcesFingerprint: this.generateDataSourcesFingerprint(request.context?.dataSources || []),
      widgetsFingerprint: this.generateWidgetsFingerprint(request.context?.currentWidgets || []),
      referencedWidgetId: request.context?.referencedWidget?.id || null,
    };

    return JSON.stringify(keyData);
  }

  /**
   * Generate fingerprint for data sources to detect changes
   */
  private static generateDataSourcesFingerprint(dataSources: any[]): string {
    if (!dataSources || dataSources.length === 0) {
      return 'none';
    }

    const fingerprint = dataSources
      .map(ds => `${ds.id}:${ds.name}:${ds.isLink}:${ds.addedByAI}`)
      .sort()
      .join('|');

    return this.hashString(fingerprint);
  }

  /**
   * Generate fingerprint for widgets to detect changes
   */
  private static generateWidgetsFingerprint(widgets: any[]): string {
    if (!widgets || widgets.length === 0) {
      return 'none';
    }

    const fingerprint = widgets
      .map(w => `${w.id}:${w.type}:${JSON.stringify(w.data)}:${w.position}`)
      .sort()
      .join('|');

    return this.hashString(fingerprint);
  }

  /**
   * Simple hash function for fingerprinting
   */
  private static hashString(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(36);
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

  /**
   * Invalidate cache when data sources change
   */
  static invalidateOnDataSourceChange(projectId: string, dataSourceId?: string): void {
    let removedCount = 0;

    for (const [key, entry] of this.cache.entries()) {
      try {
        const keyData = JSON.parse(key);
        if (keyData.projectId === projectId) {
          // Invalidate all cache entries for the project when data sources change
          // since the fingerprint will be different
          this.cache.delete(key);
          removedCount++;
        }
      } catch (error) {
        this.cache.delete(key);
        removedCount++;
      }
    }

    if (removedCount > 0) {
      console.log(`Invalidated ${removedCount} cache entries due to data source change in project ${projectId}`);
    }
  }

  /**
   * Invalidate cache when widgets change
   */
  static invalidateOnWidgetChange(projectId: string, widgetId?: string): void {
    let removedCount = 0;

    for (const [key, entry] of this.cache.entries()) {
      try {
        const keyData = JSON.parse(key);
        if (keyData.projectId === projectId) {
          // Invalidate all cache entries for the project when widgets change
          // since the fingerprint will be different
          this.cache.delete(key);
          removedCount++;
        }
      } catch (error) {
        this.cache.delete(key);
        removedCount++;
      }
    }

    if (removedCount > 0) {
      console.log(`Invalidated ${removedCount} cache entries due to widget change in project ${projectId}`);
    }
  }

  /**
   * Smart invalidation based on request similarity
   */
  static invalidateSimilarRequests(request: AIRequest): void {
    const targetProjectId = request.projectId;
    let removedCount = 0;

    for (const [key, entry] of this.cache.entries()) {
      try {
        const keyData = JSON.parse(key);
        if (keyData.projectId === targetProjectId) {
          // For r1/r2 modes, invalidate more aggressively since context matters more
          if (request.mode === 'r1' || request.mode === 'r2') {
            this.cache.delete(key);
            removedCount++;
          }
          // For f1/l1 modes, only invalidate if query is very similar
          else if (this.areQueriesSimilar(keyData.query, request.query.toLowerCase().trim())) {
            this.cache.delete(key);
            removedCount++;
          }
        }
      } catch (error) {
        this.cache.delete(key);
        removedCount++;
      }
    }

    if (removedCount > 0) {
      console.log(`Invalidated ${removedCount} similar cache entries`);
    }
  }

  /**
   * Check if two queries are similar enough to invalidate cache
   */
  private static areQueriesSimilar(query1: string, query2: string): boolean {
    // Simple similarity check - can be enhanced with more sophisticated algorithms
    const words1 = new Set(query1.split(/\s+/));
    const words2 = new Set(query2.split(/\s+/));
    
    const intersection = new Set([...words1].filter(x => words2.has(x)));
    const union = new Set([...words1, ...words2]);
    
    const similarity = intersection.size / union.size;
    return similarity > 0.7; // 70% similarity threshold
  }
}