import { Project, Prisma } from '@prisma/client';
import { BaseRepository } from './base';

/**
 * Repository for Project CRUD operations
 * Maintains compatibility with original PerplexiGrid ProjectsAPI
 */
export class ProjectRepository extends BaseRepository {
  /**
   * Get all projects for a user, ordered by creation date (newest first)
   */
  static async findByUserId(userId: string): Promise<Project[]> {
    this.validateUserId(userId);

    try {
      return await this.prisma.project.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: {
              widgets: true,
              dataSources: true,
            },
          },
        },
      });
    } catch (error) {
      this.handleError(error, 'fetching projects');
    }
  }

  /**
   * Create a new project
   */
  static async create(data: {
    name: string;
    description?: string;
    userId: string;
  }): Promise<Project> {
    this.validateUserId(data.userId);

    try {
      return await this.prisma.project.create({
        data: {
          name: data.name || 'Untitled Project',
          description: data.description || '',
          userId: data.userId,
          sourcesCount: 0,
          widgetsCount: 0,
        },
      });
    } catch (error) {
      this.handleError(error, 'creating project');
    }
  }

  /**
   * Update project basic information
   */
  static async update(
    id: string,
    data: {
      name?: string;
      description?: string;
    }
  ): Promise<Project> {
    try {
      return await this.prisma.project.update({
        where: { id },
        data,
      });
    } catch (error) {
      this.handleError(error, 'updating project');
    }
  }

  /**
   * Update data sources count
   */
  static async updateDataSourcesCount(id: string, count: number): Promise<Project> {
    try {
      return await this.prisma.project.update({
        where: { id },
        data: { sourcesCount: count },
      });
    } catch (error) {
      this.handleError(error, 'updating data sources count');
    }
  }

  /**
   * Update widgets count
   */
  static async updateWidgetsCount(id: string, count: number): Promise<Project> {
    try {
      return await this.prisma.project.update({
        where: { id },
        data: { widgetsCount: count },
      });
    } catch (error) {
      this.handleError(error, 'updating widgets count');
    }
  }

  /**
   * Increment data sources count
   */
  static async incrementDataSourcesCount(id: string): Promise<Project> {
    try {
      return await this.prisma.project.update({
        where: { id },
        data: {
          sourcesCount: {
            increment: 1,
          },
        },
      });
    } catch (error) {
      this.handleError(error, 'incrementing data sources count');
    }
  }

  /**
   * Increment widgets count
   */
  static async incrementWidgetsCount(id: string): Promise<Project> {
    try {
      return await this.prisma.project.update({
        where: { id },
        data: {
          widgetsCount: {
            increment: 1,
          },
        },
      });
    } catch (error) {
      this.handleError(error, 'incrementing widgets count');
    }
  }

  /**
   * Decrement data sources count (minimum 0)
   */
  static async decrementDataSourcesCount(id: string): Promise<Project> {
    try {
      // First get current count to ensure we don't go below 0
      const project = await this.prisma.project.findUnique({
        where: { id },
        select: { sourcesCount: true },
      });

      if (!project) {
        throw new Error('Project not found');
      }

      const newCount = Math.max(0, project.sourcesCount - 1);

      return await this.prisma.project.update({
        where: { id },
        data: { sourcesCount: newCount },
      });
    } catch (error) {
      this.handleError(error, 'decrementing data sources count');
    }
  }

  /**
   * Decrement widgets count (minimum 0)
   */
  static async decrementWidgetsCount(id: string): Promise<Project> {
    try {
      // First get current count to ensure we don't go below 0
      const project = await this.prisma.project.findUnique({
        where: { id },
        select: { widgetsCount: true },
      });

      if (!project) {
        throw new Error('Project not found');
      }

      const newCount = Math.max(0, project.widgetsCount - 1);

      return await this.prisma.project.update({
        where: { id },
        data: { widgetsCount: newCount },
      });
    } catch (error) {
      this.handleError(error, 'decrementing widgets count');
    }
  }

  /**
   * Delete a project
   */
  static async delete(id: string): Promise<void> {
    try {
      await this.prisma.project.delete({
        where: { id },
      });
    } catch (error) {
      this.handleError(error, 'deleting project');
    }
  }

  /**
   * Update project theme
   */
  static async updateTheme(id: string, theme: string): Promise<Project> {
    try {
      return await this.prisma.project.update({
        where: { id },
        data: { theme },
      });
    } catch (error) {
      this.handleError(error, 'updating project theme');
    }
  }

  /**
   * Get shared with list for a project
   */
  static async getSharedWith(id: string): Promise<string[]> {
    try {
      const project = await this.prisma.project.findUnique({
        where: { id },
        select: { sharedWith: true },
      });

      if (!project) {
        throw new Error('Project not found');
      }

      return project.sharedWith;
    } catch (error) {
      this.handleError(error, 'fetching shared with list');
    }
  }

  /**
   * Update shared with list for a project
   */
  static async updateSharedWith(id: string, sharedWith: string[]): Promise<Project> {
    try {
      return await this.prisma.project.update({
        where: { id },
        data: { sharedWith },
      });
    } catch (error) {
      this.handleError(error, 'updating shared with list');
    }
  }

  /**
   * Find project by ID and user ID (for authorization)
   */
  static async findByIdAndUserId(id: string, userId: string): Promise<Project | null> {
    this.validateUserId(userId);

    try {
      return await this.prisma.project.findFirst({
        where: { id, userId },
        include: {
          widgets: {
            orderBy: { position: 'asc' },
          },
          dataSources: {
            orderBy: { createdAt: 'desc' },
          },
          messages: {
            orderBy: { createdAt: 'asc' },
          },
          _count: {
            select: {
              widgets: true,
              dataSources: true,
            },
          },
        },
      });
    } catch (error) {
      this.handleError(error, 'fetching project by ID and user ID');
    }
  }

  /**
   * Find project by ID (without user restriction, for shared projects)
   */
  static async findById(id: string): Promise<Project | null> {
    try {
      return await this.prisma.project.findUnique({
        where: { id },
        include: {
          widgets: {
            orderBy: { position: 'asc' },
          },
          dataSources: {
            orderBy: { createdAt: 'desc' },
          },
          messages: {
            orderBy: { createdAt: 'asc' },
          },
          _count: {
            select: {
              widgets: true,
              dataSources: true,
            },
          },
        },
      });
    } catch (error) {
      this.handleError(error, 'fetching project by ID');
    }
  }
}