import { AIRequest, AIResponse } from './types';
import { PerplexityService } from './perplexity';
import { GeminiService } from './gemini';
import { AIResponseProcessor } from './processor';
import { AIResponseCache } from './cache';
import { APIError } from '../api-response';

export class AIService {
  private static readonly MAX_RETRIES = 2;
  private static readonly RETRY_DELAY = 1000; // 1 second

  /**
   * Generate dashboard content with automatic fallback, caching, and validation
   */
  static async generateDashboard(request: AIRequest): Promise<AIResponse> {
    // Check cache first
    const cachedResponse = AIResponseCache.get(request);
    if (cachedResponse) {
      return cachedResponse;
    }

    let rawResponse: AIResponse;

    // Try Perplexity first (primary service)
    try {
      console.log(`Attempting dashboard generation with Perplexity (mode: ${request.mode})`);
      rawResponse = await this.withRetry(() => 
        PerplexityService.generateDashboard(request)
      );
      
      console.log('Successfully generated dashboard with Perplexity');
    } catch (perplexityError) {
      console.warn('Perplexity service failed:', perplexityError);
      
      // Fallback to Gemini
      try {
        console.log('Falling back to Gemini service');
        rawResponse = await this.withRetry(() => 
          GeminiService.generateDashboard(request)
        );
        
        console.log('Successfully generated dashboard with Gemini fallback');
      } catch (geminiError) {
        console.error('Both AI services failed:', { perplexityError, geminiError });
        
        // Create fallback response
        const fallbackResponse = AIResponseProcessor.createFallbackResponse(
          'AI services are temporarily unavailable',
          request.mode
        );
        
        return fallbackResponse;
      }
    }

    // Validate and process the response
    try {
      const validatedResponse = await AIResponseProcessor.processResponse(rawResponse);
      
      // Cache the validated response
      AIResponseCache.set(request, validatedResponse);
      
      return validatedResponse;
    } catch (validationError) {
      console.error('AI response validation failed:', validationError);
      
      // Return fallback response for validation errors
      const fallbackResponse = AIResponseProcessor.createFallbackResponse(
        'Generated content failed validation',
        request.mode
      );
      
      return fallbackResponse;
    }
  }

  /**
   * Test both AI services
   */
  static async testServices(): Promise<{
    perplexity: boolean;
    gemini: boolean;
    overall: boolean;
  }> {
    const results = {
      perplexity: false,
      gemini: false,
      overall: false,
    };

    // Test Perplexity
    try {
      const testRequest: AIRequest = {
        mode: 'l1',
        query: 'Create a simple KPI widget showing the number 42',
        projectId: 'test',
      };
      
      await PerplexityService.generateDashboard(testRequest);
      results.perplexity = true;
    } catch (error) {
      console.warn('Perplexity service test failed:', error);
    }

    // Test Gemini
    try {
      results.gemini = await GeminiService.testConnection();
    } catch (error) {
      console.warn('Gemini service test failed:', error);
    }

    results.overall = results.perplexity || results.gemini;
    return results;
  }

  /**
   * Retry logic with exponential backoff
   */
  private static async withRetry<T>(
    operation: () => Promise<T>,
    maxRetries: number = this.MAX_RETRIES
  ): Promise<T> {
    let lastError: Error;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Unknown error');
        
        if (attempt === maxRetries) {
          throw lastError;
        }

        // Exponential backoff
        const delay = this.RETRY_DELAY * Math.pow(2, attempt);
        console.log(`Retry attempt ${attempt + 1} after ${delay}ms delay`);
        await this.sleep(delay);
      }
    }

    throw lastError!;
  }

  /**
   * Sleep utility for retry delays
   */
  private static sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Rate limiting check (placeholder for future implementation)
   */
  private static async checkRateLimit(service: 'perplexity' | 'gemini'): Promise<boolean> {
    // TODO: Implement rate limiting logic
    // For now, always allow requests
    return true;
  }

  /**
   * Get service health status
   */
  static async getHealthStatus(): Promise<{
    status: 'healthy' | 'degraded' | 'unhealthy';
    services: {
      perplexity: 'up' | 'down' | 'unknown';
      gemini: 'up' | 'down' | 'unknown';
    };
    timestamp: string;
  }> {
    const testResults = await this.testServices();
    
    let status: 'healthy' | 'degraded' | 'unhealthy';
    if (testResults.perplexity && testResults.gemini) {
      status = 'healthy';
    } else if (testResults.overall) {
      status = 'degraded';
    } else {
      status = 'unhealthy';
    }

    return {
      status,
      services: {
        perplexity: testResults.perplexity ? 'up' : 'down',
        gemini: testResults.gemini ? 'up' : 'down',
      },
      timestamp: new Date().toISOString(),
    };
  }
}
