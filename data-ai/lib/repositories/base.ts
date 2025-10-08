import { prisma } from '@/lib/db';

/**
 * Base repository class providing common database utilities
 * and error handling patterns for all repositories
 */
export abstract class BaseRepository {
  protected static prisma = prisma;

  /**
   * Handle database errors with consistent error messages
   */
  protected static handleError(error: unknown, operation: string): never {
    console.error(`Database error during ${operation}:`, error);
    
    if (error instanceof Error) {
      throw new Error(`${operation} failed: ${error.message}`);
    }
    
    throw new Error(`${operation} failed: Unknown error`);
  }

  /**
   * Validate that a user ID is provided for user-scoped operations
   */
  protected static validateUserId(userId: string | undefined): asserts userId is string {
    if (!userId) {
      throw new Error('User ID is required for this operation');
    }
  }

  /**
   * Validate that a project ID is provided for project-scoped operations
   */
  protected static validateProjectId(projectId: string | undefined): asserts projectId is string {
    if (!projectId) {
      throw new Error('Project ID is required for this operation');
    }
  }
}