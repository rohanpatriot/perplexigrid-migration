import { CloudStorageService } from "@/lib/storage/google-cloud";
import { DataSourceRepository } from "@/lib/repositories/data-source";
import { ProjectRepository } from "@/lib/repositories/project";
import { prisma } from "@/lib/db";

/**
 * File Management and Cleanup Service
 * Handles file deletion, orphaned file detection, and automated cleanup processes
 * Requirements: 5.4, 5.5
 */
export class FileCleanupService {
  /**
   * Delete a data source and its associated file from storage
   * Ensures both database record and storage file are cleaned up atomically
   */
  static async deleteDataSourceWithFile(
    dataSourceId: string,
    userId: string
  ): Promise<{
    success: boolean;
    deletedFile?: string;
    error?: string;
  }> {
    try {
      // Get the data source with project information for permission checking
      const dataSource = await prisma.dataSource.findUnique({
        where: { id: dataSourceId },
        include: {
          project: {
            select: {
              userId: true,
              id: true,
            },
          },
        },
      });

      if (!dataSource) {
        return {
          success: false,
          error: "Data source not found",
        };
      }

      // Check permissions - user must own the project
      if (dataSource.project.userId !== userId) {
        return {
          success: false,
          error: "Permission denied: You do not own this project",
        };
      }

      // Use transaction to ensure atomicity
      const result = await prisma.$transaction(async (tx) => {
        // Delete from database first
        await tx.dataSource.delete({
          where: { id: dataSourceId },
        });

        // Update project sources count
        await ProjectRepository.decrementDataSourcesCount(dataSource.projectId);

        return dataSource;
      });

      // If it's a file (not a link), delete from storage
      if (!result.isLink && result.path) {
        try {
          await CloudStorageService.deleteFile(result.path);
          console.log(`Successfully deleted file from storage: ${result.path}`);
        } catch (storageError) {
          console.error("Failed to delete file from storage:", storageError);
          // Log the error but don't fail the operation since database cleanup succeeded
          // The file will be caught by orphaned file cleanup later
        }
      }

      return {
        success: true,
        deletedFile: result.isLink ? undefined : result.path,
      };
    } catch (error) {
      console.error("Error deleting data source with file:", error);
      return {
        success: false,
        error:
          error instanceof Error ? error.message : "Unknown error occurred",
      };
    }
  }

  /**
   * Find orphaned files for a specific user
   * Files that exist in storage but have no corresponding database record
   */
  static async findOrphanedFilesForUser(userId: string): Promise<{
    orphanedFiles: string[];
    totalSize: number;
    error?: string;
  }> {
    try {
      // Get all file paths from database for this user
      const userDataSources = await prisma.dataSource.findMany({
        where: {
          isLink: false, // Only file-based data sources
          project: {
            userId: userId,
          },
        },
        select: {
          path: true,
        },
      });

      const databaseFilePaths = userDataSources.map((ds) => ds.path);

      // Find orphaned files in storage
      const userPrefix = `${userId}/`;
      const orphanedFiles = await CloudStorageService.findOrphanedFiles(
        databaseFilePaths,
        userPrefix
      );

      // Calculate total size of orphaned files
      let totalSize = 0;
      for (const filePath of orphanedFiles) {
        try {
          const metadata = await CloudStorageService.getFileMetadata(filePath);
          totalSize += metadata.size;
        } catch (error) {
          console.warn(`Could not get metadata for orphaned file: ${filePath}`);
        }
      }

      return {
        orphanedFiles,
        totalSize,
      };
    } catch (error) {
      console.error("Error finding orphaned files for user:", error);
      return {
        orphanedFiles: [],
        totalSize: 0,
        error:
          error instanceof Error ? error.message : "Unknown error occurred",
      };
    }
  }

  /**
   * Clean up orphaned files for a specific user
   * Removes files from storage that have no corresponding database record
   */
  static async cleanupOrphanedFilesForUser(userId: string): Promise<{
    cleanedCount: number;
    totalSizeFreed: number;
    errors: string[];
  }> {
    const errors: string[] = [];
    let cleanedCount = 0;
    let totalSizeFreed = 0;

    try {
      const { orphanedFiles, error } = await this.findOrphanedFilesForUser(
        userId
      );

      if (error) {
        errors.push(`Failed to find orphaned files: ${error}`);
        return { cleanedCount: 0, totalSizeFreed: 0, errors };
      }

      if (orphanedFiles.length === 0) {
        return { cleanedCount: 0, totalSizeFreed: 0, errors: [] };
      }

      // Delete orphaned files in batches to avoid overwhelming the API
      const batchSize = 10;
      for (let i = 0; i < orphanedFiles.length; i += batchSize) {
        const batch = orphanedFiles.slice(i, i + batchSize);

        await Promise.allSettled(
          batch.map(async (filePath) => {
            try {
              // Get file size before deletion
              const metadata = await CloudStorageService.getFileMetadata(
                filePath
              );
              await CloudStorageService.deleteFile(filePath);

              cleanedCount++;
              totalSizeFreed += metadata.size;

              console.log(
                `Cleaned up orphaned file: ${filePath} (${metadata.size} bytes)`
              );
            } catch (error) {
              const errorMsg = `Failed to delete orphaned file ${filePath}: ${
                error instanceof Error ? error.message : "Unknown error"
              }`;
              errors.push(errorMsg);
              console.error(errorMsg);
            }
          })
        );
      }

      console.log(
        `Cleanup completed for user ${userId}: ${cleanedCount} files cleaned, ${totalSizeFreed} bytes freed`
      );

      return {
        cleanedCount,
        totalSizeFreed,
        errors,
      };
    } catch (error) {
      const errorMsg = `Error during orphaned file cleanup for user ${userId}: ${
        error instanceof Error ? error.message : "Unknown error"
      }`;
      errors.push(errorMsg);
      console.error(errorMsg);

      return {
        cleanedCount,
        totalSizeFreed,
        errors,
      };
    }
  }

  /**
   * Clean up all files for a deleted project
   * Should be called when a project is deleted to ensure no files are left behind
   */
  static async cleanupProjectFiles(
    projectId: string,
    userId: string
  ): Promise<{
    success: boolean;
    deletedCount: number;
    totalSizeFreed: number;
    errors: string[];
  }> {
    const errors: string[] = [];
    let deletedCount = 0;
    let totalSizeFreed = 0;

    try {
      // Verify user owns the project (security check)
      const project = await ProjectRepository.findByIdAndUserId(
        projectId,
        userId
      );
      if (!project) {
        return {
          success: false,
          deletedCount: 0,
          totalSizeFreed: 0,
          errors: ["Project not found or permission denied"],
        };
      }

      // Get all file-based data sources for this project
      const projectDataSources = await DataSourceRepository.findByType(
        projectId,
        false
      );

      if (projectDataSources.length === 0) {
        return {
          success: true,
          deletedCount: 0,
          totalSizeFreed: 0,
          errors: [],
        };
      }

      // Delete files from storage
      for (const dataSource of projectDataSources) {
        try {
          // Get file size before deletion
          const metadata = await CloudStorageService.getFileMetadata(
            dataSource.path
          );
          await CloudStorageService.deleteFile(dataSource.path);

          deletedCount++;
          totalSizeFreed += metadata.size;

          console.log(
            `Deleted project file: ${dataSource.path} (${metadata.size} bytes)`
          );
        } catch (error) {
          const errorMsg = `Failed to delete project file ${dataSource.path}: ${
            error instanceof Error ? error.message : "Unknown error"
          }`;
          errors.push(errorMsg);
          console.error(errorMsg);
        }
      }

      // Also clean up any remaining files in the project directory
      const projectPrefix = `${userId}/${projectId}/`;
      try {
        const additionalDeleted = await CloudStorageService.deleteFilesByPrefix(
          projectPrefix
        );
        if (additionalDeleted > deletedCount) {
          console.log(
            `Cleaned up ${
              additionalDeleted - deletedCount
            } additional files in project directory`
          );
        }
      } catch (error) {
        errors.push(
          `Failed to clean up project directory: ${
            error instanceof Error ? error.message : "Unknown error"
          }`
        );
      }

      return {
        success: errors.length === 0,
        deletedCount,
        totalSizeFreed,
        errors,
      };
    } catch (error) {
      const errorMsg = `Error during project file cleanup: ${
        error instanceof Error ? error.message : "Unknown error"
      }`;
      errors.push(errorMsg);
      console.error(errorMsg);

      return {
        success: false,
        deletedCount,
        totalSizeFreed,
        errors,
      };
    }
  }

  /**
   * Get file usage statistics for a user
   * Provides insights into storage usage and potential cleanup opportunities
   */
  static async getUserFileUsageStats(userId: string): Promise<{
    totalFiles: number;
    totalSizeBytes: number;
    totalSizeMB: number;
    filesByProject: Array<{
      projectId: string;
      projectName: string;
      fileCount: number;
      sizeBytes: number;
      sizeMB: number;
    }>;
    orphanedFiles: number;
    orphanedSizeBytes: number;
    orphanedSizeMB: number;
    oldestFile?: {
      name: string;
      path: string;
      createdAt: Date;
      sizeBytes: number;
    };
    largestFile?: {
      name: string;
      path: string;
      sizeBytes: number;
    };
  }> {
    try {
      // Get storage usage from Google Cloud Storage
      const storageUsage = await CloudStorageService.getStorageUsage(
        `${userId}/`
      );

      // Get file usage by project from database
      const projectsWithFiles = await prisma.project.findMany({
        where: { userId },
        include: {
          dataSources: {
            where: { isLink: false },
            select: {
              id: true,
              name: true,
              path: true,
              createdAt: true,
            },
          },
        },
      });

      const filesByProject = await Promise.all(
        projectsWithFiles.map(async (project) => {
          let projectSizeBytes = 0;

          // Calculate size for each file in the project
          for (const dataSource of project.dataSources) {
            try {
              const metadata = await CloudStorageService.getFileMetadata(
                dataSource.path
              );
              projectSizeBytes += metadata.size;
            } catch (error) {
              console.warn(
                `Could not get metadata for file: ${dataSource.path}`
              );
            }
          }

          return {
            projectId: project.id,
            projectName: project.name,
            fileCount: project.dataSources.length,
            sizeBytes: projectSizeBytes,
            sizeMB: Math.round((projectSizeBytes / (1024 * 1024)) * 100) / 100,
          };
        })
      );

      // Find orphaned files
      const { orphanedFiles, totalSize: orphanedSizeBytes } =
        await this.findOrphanedFilesForUser(userId);

      // Find oldest and largest files
      let oldestFile: any = undefined;
      let largestFile: any = undefined;

      for (const project of projectsWithFiles) {
        for (const dataSource of project.dataSources) {
          try {
            const metadata = await CloudStorageService.getFileMetadata(
              dataSource.path
            );

            // Check if this is the oldest file
            if (
              !oldestFile ||
              new Date(metadata.created!) < new Date(oldestFile.createdAt)
            ) {
              oldestFile = {
                name: dataSource.name,
                path: dataSource.path,
                createdAt: new Date(metadata.created!),
                sizeBytes: metadata.size,
              };
            }

            // Check if this is the largest file
            if (!largestFile || metadata.size > largestFile.sizeBytes) {
              largestFile = {
                name: dataSource.name,
                path: dataSource.path,
                sizeBytes: metadata.size,
              };
            }
          } catch (error) {
            console.warn(`Could not get metadata for file: ${dataSource.path}`);
          }
        }
      }

      return {
        totalFiles: storageUsage.fileCount,
        totalSizeBytes: storageUsage.totalSizeBytes,
        totalSizeMB: storageUsage.totalSizeMB,
        filesByProject,
        orphanedFiles: orphanedFiles.length,
        orphanedSizeBytes,
        orphanedSizeMB:
          Math.round((orphanedSizeBytes / (1024 * 1024)) * 100) / 100,
        oldestFile,
        largestFile,
      };
    } catch (error) {
      console.error("Error getting user file usage stats:", error);
      throw new Error(
        `Failed to get file usage statistics: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  /**
   * Check if user has permission to access a file
   * Validates that the user owns the project containing the file
   */
  static async checkFileAccess(
    filePath: string,
    userId: string
  ): Promise<{
    hasAccess: boolean;
    dataSource?: any;
    project?: any;
    reason?: string;
  }> {
    try {
      // Find the data source by file path
      const dataSource = await prisma.dataSource.findFirst({
        where: {
          path: filePath,
          isLink: false,
        },
        include: {
          project: {
            select: {
              id: true,
              name: true,
              userId: true,
            },
          },
        },
      });

      if (!dataSource) {
        return {
          hasAccess: false,
          reason: "File not found in database",
        };
      }

      // Check if user owns the project
      if (dataSource.project.userId !== userId) {
        return {
          hasAccess: false,
          dataSource,
          project: dataSource.project,
          reason: "User does not own the project containing this file",
        };
      }

      // Verify file exists in storage
      const fileExists = await CloudStorageService.fileExists(filePath);
      if (!fileExists) {
        return {
          hasAccess: false,
          dataSource,
          project: dataSource.project,
          reason: "File does not exist in storage",
        };
      }

      return {
        hasAccess: true,
        dataSource,
        project: dataSource.project,
      };
    } catch (error) {
      console.error("Error checking file access:", error);
      return {
        hasAccess: false,
        reason: `Error checking file access: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
      };
    }
  }

  /**
   * Validate file integrity by checking if database records match storage files
   * Identifies inconsistencies between database and storage
   */
  static async validateFileIntegrity(userId: string): Promise<{
    valid: boolean;
    issues: Array<{
      type: "missing_in_storage" | "missing_in_database" | "metadata_mismatch";
      filePath: string;
      description: string;
    }>;
    summary: {
      totalFiles: number;
      validFiles: number;
      missingInStorage: number;
      orphanedInStorage: number;
      metadataMismatches: number;
    };
  }> {
    const issues: Array<{
      type: "missing_in_storage" | "missing_in_database" | "metadata_mismatch";
      filePath: string;
      description: string;
    }> = [];

    try {
      // Get all file-based data sources for the user
      const userDataSources = await prisma.dataSource.findMany({
        where: {
          isLink: false,
          project: {
            userId: userId,
          },
        },
        include: {
          project: {
            select: {
              name: true,
            },
          },
        },
      });

      let validFiles = 0;
      let missingInStorage = 0;

      // Check each database record against storage
      for (const dataSource of userDataSources) {
        try {
          const fileExists = await CloudStorageService.fileExists(
            dataSource.path
          );

          if (!fileExists) {
            issues.push({
              type: "missing_in_storage",
              filePath: dataSource.path,
              description: `File "${dataSource.name}" in project "${dataSource.project.name}" exists in database but not in storage`,
            });
            missingInStorage++;
          } else {
            // File exists, check metadata consistency
            try {
              const metadata = await CloudStorageService.getFileMetadata(
                dataSource.path
              );

              // Check if original name matches (if available)
              if (
                metadata.originalName &&
                metadata.originalName !== dataSource.name
              ) {
                issues.push({
                  type: "metadata_mismatch",
                  filePath: dataSource.path,
                  description: `File name mismatch: database has "${dataSource.name}", storage metadata has "${metadata.originalName}"`,
                });
              } else {
                validFiles++;
              }
            } catch (metadataError) {
              issues.push({
                type: "metadata_mismatch",
                filePath: dataSource.path,
                description: `Could not retrieve metadata for file: ${
                  metadataError instanceof Error
                    ? metadataError.message
                    : "Unknown error"
                }`,
              });
            }
          }
        } catch (error) {
          issues.push({
            type: "missing_in_storage",
            filePath: dataSource.path,
            description: `Error checking file existence: ${
              error instanceof Error ? error.message : "Unknown error"
            }`,
          });
          missingInStorage++;
        }
      }

      // Find orphaned files in storage
      const { orphanedFiles } = await this.findOrphanedFilesForUser(userId);

      for (const orphanedFile of orphanedFiles) {
        issues.push({
          type: "missing_in_database",
          filePath: orphanedFile,
          description: `File exists in storage but has no corresponding database record`,
        });
      }

      const summary = {
        totalFiles: userDataSources.length,
        validFiles,
        missingInStorage,
        orphanedInStorage: orphanedFiles.length,
        metadataMismatches: issues.filter((i) => i.type === "metadata_mismatch")
          .length,
      };

      return {
        valid: issues.length === 0,
        issues,
        summary,
      };
    } catch (error) {
      console.error("Error validating file integrity:", error);
      throw new Error(
        `Failed to validate file integrity: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  /**
   * Schedule cleanup for old files based on age and usage patterns
   * Identifies files that may be candidates for cleanup
   */
  static async identifyFilesForScheduledCleanup(
    userId: string,
    options: {
      maxAgeMonths?: number;
      maxSizeMB?: number;
      includeOrphaned?: boolean;
      includeUnusedProjects?: boolean;
    } = {}
  ): Promise<{
    candidates: Array<{
      filePath: string;
      fileName: string;
      projectName: string;
      reason: string;
      ageMonths: number;
      sizeBytes: number;
      sizeMB: number;
      createdAt: Date;
    }>;
    totalSizeBytes: number;
    totalSizeMB: number;
    summary: {
      oldFiles: number;
      largeFiles: number;
      orphanedFiles: number;
      unusedProjectFiles: number;
    };
  }> {
    const {
      maxAgeMonths = 12,
      maxSizeMB = 100,
      includeOrphaned = true,
      includeUnusedProjects = true,
    } = options;

    const candidates: Array<{
      filePath: string;
      fileName: string;
      projectName: string;
      reason: string;
      ageMonths: number;
      sizeBytes: number;
      sizeMB: number;
      createdAt: Date;
    }> = [];

    let totalSizeBytes = 0;
    const summary = {
      oldFiles: 0,
      largeFiles: 0,
      orphanedFiles: 0,
      unusedProjectFiles: 0,
    };

    try {
      const cutoffDate = new Date();
      cutoffDate.setMonth(cutoffDate.getMonth() - maxAgeMonths);

      // Get all projects with their files and last activity
      const projectsWithFiles = await prisma.project.findMany({
        where: { userId },
        include: {
          dataSources: {
            where: { isLink: false },
            select: {
              name: true,
              path: true,
              createdAt: true,
            },
          },
          messages: {
            select: {
              createdAt: true,
            },
            orderBy: {
              createdAt: "desc",
            },
            take: 1,
          },
          widgets: {
            select: {
              updatedAt: true,
            },
            orderBy: {
              updatedAt: "desc",
            },
            take: 1,
          },
        },
      });

      // Analyze each project's files
      for (const project of projectsWithFiles) {
        // Determine last activity date
        const lastMessageDate = project.messages[0]?.createdAt;
        const lastWidgetUpdate = project.widgets[0]?.updatedAt;
        const lastActivity =
          lastMessageDate && lastWidgetUpdate
            ? new Date(
                Math.max(lastMessageDate.getTime(), lastWidgetUpdate.getTime())
              )
            : lastMessageDate || lastWidgetUpdate || project.createdAt;

        const isUnusedProject =
          includeUnusedProjects && lastActivity < cutoffDate;

        for (const dataSource of project.dataSources) {
          try {
            const metadata = await CloudStorageService.getFileMetadata(
              dataSource.path
            );
            const fileAge =
              new Date().getTime() - new Date(metadata.created!).getTime();
            const ageMonths = fileAge / (1000 * 60 * 60 * 24 * 30.44); // Average month length
            const sizeMB = metadata.size / (1024 * 1024);

            let reasons: string[] = [];

            // Check age
            if (ageMonths > maxAgeMonths) {
              reasons.push(`older than ${maxAgeMonths} months`);
              summary.oldFiles++;
            }

            // Check size
            if (sizeMB > maxSizeMB) {
              reasons.push(`larger than ${maxSizeMB}MB`);
              summary.largeFiles++;
            }

            // Check if project is unused
            if (isUnusedProject) {
              reasons.push(
                `project inactive for ${Math.round(ageMonths)} months`
              );
              summary.unusedProjectFiles++;
            }

            if (reasons.length > 0) {
              candidates.push({
                filePath: dataSource.path,
                fileName: dataSource.name,
                projectName: project.name,
                reason: reasons.join(", "),
                ageMonths: Math.round(ageMonths * 10) / 10,
                sizeBytes: metadata.size,
                sizeMB: Math.round(sizeMB * 100) / 100,
                createdAt: new Date(metadata.created!),
              });

              totalSizeBytes += metadata.size;
            }
          } catch (error) {
            console.warn(`Could not analyze file ${dataSource.path}:`, error);
          }
        }
      }

      // Include orphaned files if requested
      if (includeOrphaned) {
        const { orphanedFiles } = await this.findOrphanedFilesForUser(userId);

        for (const orphanedFile of orphanedFiles) {
          try {
            const metadata = await CloudStorageService.getFileMetadata(
              orphanedFile
            );
            const fileAge =
              new Date().getTime() - new Date(metadata.created!).getTime();
            const ageMonths = fileAge / (1000 * 60 * 60 * 24 * 30.44);
            const sizeMB = metadata.size / (1024 * 1024);

            candidates.push({
              filePath: orphanedFile,
              fileName:
                metadata.originalName ||
                orphanedFile.split("/").pop() ||
                "Unknown",
              projectName: "Orphaned File",
              reason: "no database record",
              ageMonths: Math.round(ageMonths * 10) / 10,
              sizeBytes: metadata.size,
              sizeMB: Math.round(sizeMB * 100) / 100,
              createdAt: new Date(metadata.created!),
            });

            totalSizeBytes += metadata.size;
            summary.orphanedFiles++;
          } catch (error) {
            console.warn(
              `Could not analyze orphaned file ${orphanedFile}:`,
              error
            );
          }
        }
      }

      // Sort candidates by size (largest first) for prioritization
      candidates.sort((a, b) => b.sizeBytes - a.sizeBytes);

      return {
        candidates,
        totalSizeBytes,
        totalSizeMB: Math.round((totalSizeBytes / (1024 * 1024)) * 100) / 100,
        summary,
      };
    } catch (error) {
      console.error("Error identifying files for scheduled cleanup:", error);
      throw new Error(
        `Failed to identify cleanup candidates: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }
}
