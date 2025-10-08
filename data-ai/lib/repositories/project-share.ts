import { ProjectShare } from '@prisma/client';
import { BaseRepository } from './base';

/**
 * Repository for ProjectShare operations
 * Handles token-based project sharing functionality
 */
export class ProjectShareRepository extends BaseRepository {
  /**
   * Create a new project share with a unique token
   */
  static async create(data: {
    projectId: string;
    permission?: string;
    expiresAt?: Date;
  }): Promise<ProjectShare> {
    this.validateProjectId(data.projectId);

    try {
      return await this.prisma.projectShare.create({
        data: {
          projectId: data.projectId,
          permission: data.permission || 'view',
          expiresAt: data.expiresAt,
        },
      });
    } catch (error) {
      this.handleError(error, 'creating project share');
    }
  }

  /**
   * Find project share by token
   */
  static async findByToken(shareToken: string): Promise<ProjectShare | null> {
    try {
      return await this.prisma.projectShare.findUnique({
        where: { shareToken },
        include: {
          project: {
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
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            },
          },
        },
      });
    } catch (error) {
      this.handleError(error, 'finding project share by token');
    }
  }

  /**
   * Find project share by project ID
   */
  static async findByProjectId(projectId: string): Promise<ProjectShare | null> {
    this.validateProjectId(projectId);

    try {
      return await this.prisma.projectShare.findUnique({
        where: { projectId },
      });
    } catch (error) {
      this.handleError(error, 'finding project share by project ID');
    }
  }

  /**
   * Update project share settings
   */
  static async update(
    projectId: string,
    data: {
      permission?: string;
      expiresAt?: Date | null;
    }
  ): Promise<ProjectShare> {
    this.validateProjectId(projectId);

    try {
      return await this.prisma.projectShare.update({
        where: { projectId },
        data,
      });
    } catch (error) {
      this.handleError(error, 'updating project share');
    }
  }

  /**
   * Delete project share (disable sharing)
   */
  static async delete(projectId: string): Promise<void> {
    this.validateProjectId(projectId);

    try {
      await this.prisma.projectShare.delete({
        where: { projectId },
      });
    } catch (error) {
      this.handleError(error, 'deleting project share');
    }
  }

  /**
   * Check if a project share is valid (not expired)
   */
  static isShareValid(projectShare: ProjectShare): boolean {
    if (!projectShare.expiresAt) {
      return true; // No expiration set
    }
    
    return new Date() < projectShare.expiresAt;
  }

  /**
   * Generate a new share token for an existing share
   */
  static async regenerateToken(projectId: string): Promise<ProjectShare> {
    this.validateProjectId(projectId);

    try {
      // Delete the existing share and create a new one to get a new token
      const existingShare = await this.findByProjectId(projectId);
      if (!existingShare) {
        throw new Error('Project share not found');
      }

      await this.delete(projectId);
      
      return await this.create({
        projectId,
        permission: existingShare.permission,
        expiresAt: existingShare.expiresAt || undefined,
      });
    } catch (error) {
      this.handleError(error, 'regenerating share token');
    }
  }
}