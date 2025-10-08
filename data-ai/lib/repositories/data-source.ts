import { DataSource, Prisma } from '@prisma/client';
import { BaseRepository } from './base';
import { ProjectRepository } from './project';

/**
 * Repository for DataSource CRUD operations with file handling
 * Maintains compatibility with original PerplexiGrid DataSourcesAPI
 */
export class DataSourceRepository extends BaseRepository {
  /**
   * Get all data sources for a project, ordered by creation date (newest first)
   */
  static async findByProjectId(projectId: string): Promise<DataSource[]> {
    this.validateProjectId(projectId);

    try {
      return await this.prisma.dataSource.findMany({
        where: { projectId },
        orderBy: { createdAt: 'desc' },
      });
    } catch (error) {
      this.handleError(error, 'fetching data sources');
    }
  }

  /**
   * Get data source by ID
   */
  static async findById(id: string): Promise<DataSource | null> {
    try {
      return await this.prisma.dataSource.findUnique({
        where: { id },
      });
    } catch (error) {
      this.handleError(error, 'fetching data source by ID');
    }
  }

  /**
   * Create a new data source
   */
  static async create(data: {
    name: string;
    path: string;
    projectId: string;
    isLink: boolean;
    addedByAI?: boolean;
  }): Promise<DataSource> {
    this.validateProjectId(data.projectId);

    try {
      // Use transaction to ensure data source creation and count update are atomic
      return await this.prisma.$transaction(async (tx) => {
        // Create the data source
        const dataSource = await tx.dataSource.create({
          data: {
            name: data.name,
            path: data.path,
            projectId: data.projectId,
            isLink: data.isLink,
            addedByAI: data.addedByAI || false,
          },
        });

        // Update project data sources count
        try {
          await ProjectRepository.incrementDataSourcesCount(data.projectId);
        } catch (countError) {
          console.error('Failed to update project data sources count:', countError);
          // Continue execution even if count update fails
        }

        return dataSource;
      });
    } catch (error) {
      this.handleError(error, 'creating data source');
    }
  }

  /**
   * Create a file-based data source
   * This method handles the file upload logic integration
   */
  static async createFile(data: {
    name: string;
    path: string; // This will be the Google Cloud Storage path
    projectId: string;
    addedByAI?: boolean;
  }): Promise<DataSource> {
    return this.create({
      name: data.name,
      path: data.path,
      projectId: data.projectId,
      isLink: false,
      addedByAI: data.addedByAI,
    });
  }

  /**
   * Create a link-based data source
   */
  static async createLink(data: {
    name: string;
    url: string;
    projectId: string;
    addedByAI?: boolean;
  }): Promise<DataSource> {
    return this.create({
      name: data.name,
      path: data.url,
      projectId: data.projectId,
      isLink: true,
      addedByAI: data.addedByAI,
    });
  }

  /**
   * Update data source name
   */
  static async updateName(id: string, name: string): Promise<DataSource> {
    try {
      return await this.prisma.dataSource.update({
        where: { id },
        data: { name },
      });
    } catch (error) {
      this.handleError(error, 'updating data source name');
    }
  }

  /**
   * Update data source
   */
  static async update(
    id: string,
    data: Partial<Omit<DataSource, 'id' | 'createdAt' | 'updatedAt'>>
  ): Promise<DataSource> {
    try {
      return await this.prisma.dataSource.update({
        where: { id },
        data,
      });
    } catch (error) {
      this.handleError(error, 'updating data source');
    }
  }

  /**
   * Delete data source
   */
  static async delete(id: string): Promise<void> {
    try {
      // Use transaction to ensure data source deletion and count update are atomic
      await this.prisma.$transaction(async (tx) => {
        // First get the data source to know which project to update
        const dataSource = await tx.dataSource.findUnique({
          where: { id },
          select: { projectId: true, path: true, isLink: true },
        });

        if (!dataSource) {
          throw new Error('Data source not found');
        }

        // Delete the data source
        await tx.dataSource.delete({
          where: { id },
        });

        // Update project data sources count
        try {
          await ProjectRepository.decrementDataSourcesCount(dataSource.projectId);
        } catch (countError) {
          console.error('Failed to update project data sources count:', countError);
          // Continue execution even if count update fails
        }

        // Note: File cleanup from Google Cloud Storage should be handled
        // by the calling service layer, not in the repository
        return dataSource;
      });
    } catch (error) {
      this.handleError(error, 'deleting data source');
    }
  }

  /**
   * Get data sources by type (file or link)
   */
  static async findByType(projectId: string, isLink: boolean): Promise<DataSource[]> {
    this.validateProjectId(projectId);

    try {
      return await this.prisma.dataSource.findMany({
        where: { 
          projectId,
          isLink,
        },
        orderBy: { createdAt: 'desc' },
      });
    } catch (error) {
      this.handleError(error, 'fetching data sources by type');
    }
  }

  /**
   * Get AI-discovered data sources for a project
   */
  static async findAIDiscovered(projectId: string): Promise<DataSource[]> {
    this.validateProjectId(projectId);

    try {
      return await this.prisma.dataSource.findMany({
        where: { 
          projectId,
          addedByAI: true,
        },
        orderBy: { createdAt: 'desc' },
      });
    } catch (error) {
      this.handleError(error, 'fetching AI-discovered data sources');
    }
  }

  /**
   * Get user-added data sources for a project
   */
  static async findUserAdded(projectId: string): Promise<DataSource[]> {
    this.validateProjectId(projectId);

    try {
      return await this.prisma.dataSource.findMany({
        where: { 
          projectId,
          addedByAI: false,
        },
        orderBy: { createdAt: 'desc' },
      });
    } catch (error) {
      this.handleError(error, 'fetching user-added data sources');
    }
  }

  /**
   * Get file-based data sources that need cleanup
   * (for maintenance operations)
   */
  static async findFilesForCleanup(projectId?: string): Promise<DataSource[]> {
    try {
      const where: Prisma.DataSourceWhereInput = {
        isLink: false, // Only file-based data sources
      };

      if (projectId) {
        where.projectId = projectId;
      }

      return await this.prisma.dataSource.findMany({
        where,
      });
    } catch (error) {
      this.handleError(error, 'fetching files for cleanup');
    }
  }

  /**
   * Check if a data source path already exists in a project
   * (to prevent duplicates)
   */
  static async existsByPath(projectId: string, path: string): Promise<boolean> {
    this.validateProjectId(projectId);

    try {
      const count = await this.prisma.dataSource.count({
        where: {
          projectId,
          path,
        },
      });

      return count > 0;
    } catch (error) {
      this.handleError(error, 'checking data source existence by path');
    }
  }

  /**
   * Get data source statistics for a project
   */
  static async getStats(projectId: string): Promise<{
    total: number;
    files: number;
    links: number;
    aiDiscovered: number;
    userAdded: number;
  }> {
    this.validateProjectId(projectId);

    try {
      const [total, files, links, aiDiscovered, userAdded] = await Promise.all([
        this.prisma.dataSource.count({ where: { projectId } }),
        this.prisma.dataSource.count({ where: { projectId, isLink: false } }),
        this.prisma.dataSource.count({ where: { projectId, isLink: true } }),
        this.prisma.dataSource.count({ where: { projectId, addedByAI: true } }),
        this.prisma.dataSource.count({ where: { projectId, addedByAI: false } }),
      ]);

      return {
        total,
        files,
        links,
        aiDiscovered,
        userAdded,
      };
    } catch (error) {
      this.handleError(error, 'getting data source statistics');
    }
  }
}