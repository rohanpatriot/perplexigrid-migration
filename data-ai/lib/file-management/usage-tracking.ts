import { CloudStorageService } from "@/lib/storage/google-cloud";
import { prisma } from "@/lib/db";

type FileRecommendation = {
  shouldArchive: boolean;
  shouldDelete: boolean;
  reason: string;
};

/**
 * File Usage Tracking Service
 * Tracks file usage patterns, access frequency, and provides analytics
 * Requirements: 5.4, 5.5
 */
export class FileUsageTrackingService {
  /**
   * Track file access event
   * Records when a file is accessed for analytics and cleanup decisions
   */
  static async trackFileAccess(
    filePath: string,
    userId: string,
    accessType: "view" | "download" | "reference" | "ai_processing",
    metadata?: {
      userAgent?: string;
      ipAddress?: string;
      projectId?: string;
      widgetId?: string;
      sessionId?: string;
    }
  ): Promise<void> {
    try {
      // In a production environment, this would be stored in a dedicated analytics table
      // For now, we'll use structured logging that can be ingested by monitoring systems
      const trackingEvent = {
        timestamp: new Date().toISOString(),
        eventType: "file_access",
        filePath,
        userId,
        accessType,
        metadata: {
          userAgent: metadata?.userAgent || "Unknown",
          ipAddress: metadata?.ipAddress || "Unknown",
          projectId: metadata?.projectId,
          widgetId: metadata?.widgetId,
          sessionId: metadata?.sessionId,
        },
      };

      // Log structured event for analytics ingestion
      console.log("FILE_USAGE_TRACKING", JSON.stringify(trackingEvent));

      // Update the data source's updatedAt timestamp to reflect recent access
      if (metadata?.projectId) {
        try {
          await prisma.dataSource.updateMany({
            where: {
              path: filePath,
              projectId: metadata.projectId,
            },
            data: {
              updatedAt: new Date(),
            },
          });
        } catch (error) {
          console.warn("Failed to update data source timestamp:", error);
        }
      }
    } catch (error) {
      console.error("Error tracking file access:", error);
      // Don't throw error as tracking shouldn't break the main operation
    }
  }

  /**
   * Get file usage statistics for a specific file
   * Analyzes access patterns and usage frequency
   */
  static async getFileUsageStats(
    filePath: string,
    userId: string,
    timeRangeMonths: number = 6
  ): Promise<{
    file: {
      name: string;
      path: string;
      size: number;
      createdAt: Date;
      lastModified: Date;
      project: {
        id: string;
        name: string;
      };
    };
    usage: {
      totalAccesses: number;
      lastAccessed: Date | null;
      accessFrequency: "high" | "medium" | "low" | "none";
      daysSinceLastAccess: number;
      isStale: boolean;
    };
    recommendations: {
      shouldArchive: boolean;
      shouldDelete: boolean;
      reason: string;
    };
  }> {
    try {
      // Get file information from database
      const dataSource = await prisma.dataSource.findFirst({
        where: {
          path: filePath,
          project: {
            userId,
          },
        },
        include: {
          project: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      if (!dataSource) {
        throw new Error("File not found or access denied");
      }

      // Get file metadata from storage
      const storageMetadata = await CloudStorageService.getFileMetadata(
        filePath
      );

      // Calculate usage metrics
      const now = new Date();
      const cutoffDate = new Date();
      cutoffDate.setMonth(cutoffDate.getMonth() - timeRangeMonths);

      // Use updatedAt as a proxy for last access (updated when file is accessed)
      const lastAccessed =
        dataSource.updatedAt > dataSource.createdAt
          ? dataSource.updatedAt
          : null;

      const daysSinceLastAccess = lastAccessed
        ? Math.floor(
            (now.getTime() - lastAccessed.getTime()) / (1000 * 60 * 60 * 24)
          )
        : Math.floor(
            (now.getTime() - dataSource.createdAt.getTime()) /
              (1000 * 60 * 60 * 24)
          );

      // Determine access frequency based on how recently the file was updated
      let accessFrequency: "high" | "medium" | "low" | "none";
      if (daysSinceLastAccess <= 7) {
        accessFrequency = "high";
      } else if (daysSinceLastAccess <= 30) {
        accessFrequency = "medium";
      } else if (daysSinceLastAccess <= 90) {
        accessFrequency = "low";
      } else {
        accessFrequency = "none";
      }

      const isStale = daysSinceLastAccess > 90; // Consider stale if not accessed in 3 months

      // Generate recommendations
      let shouldArchive = false;
      let shouldDelete = false;
      let reason = "File is actively used";

      if (daysSinceLastAccess > 365) {
        shouldDelete = true;
        reason = "File has not been accessed in over a year";
      } else if (daysSinceLastAccess > 180) {
        shouldArchive = true;
        reason = "File has not been accessed in over 6 months";
      } else if (
        storageMetadata.size > 100 * 1024 * 1024 &&
        daysSinceLastAccess > 60
      ) {
        shouldArchive = true;
        reason = "Large file (>100MB) with low recent usage";
      }

      return {
        file: {
          name: dataSource.name,
          path: dataSource.path,
          size: storageMetadata.size,
          createdAt: dataSource.createdAt,
          lastModified: new Date(storageMetadata.updated!),
          project: dataSource.project,
        },
        usage: {
          totalAccesses: lastAccessed ? 1 : 0, // Simplified - in production would track actual access count
          lastAccessed,
          accessFrequency,
          daysSinceLastAccess,
          isStale,
        },
        recommendations: {
          shouldArchive,
          shouldDelete,
          reason,
        },
      };
    } catch (error) {
      console.error("Error getting file usage stats:", error);
      throw new Error(
        `Failed to get file usage statistics: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  /**
   * Get usage analytics for all files owned by a user
   * Provides comprehensive usage insights for cleanup decisions
   */
  static async getUserFileUsageAnalytics(
    userId: string,
    options: {
      timeRangeMonths?: number;
      includeRecommendations?: boolean;
      sortBy?: "size" | "age" | "usage" | "name";
      sortOrder?: "asc" | "desc";
      limit?: number;
    } = {}
  ): Promise<{
    summary: {
      totalFiles: number;
      totalSizeBytes: number;
      totalSizeMB: number;
      activeFiles: number;
      staleFiles: number;
      largeFiles: number;
      oldFiles: number;
    };
    files: Array<{
      id: string;
      name: string;
      path: string;
      size: number;
      createdAt: Date;
      lastAccessed: Date | null;
      daysSinceLastAccess: number;
      accessFrequency: "high" | "medium" | "low" | "none";
      isStale: boolean;
      project: {
        id: string;
        name: string;
      };
      recommendations?: {
        shouldArchive: boolean;
        shouldDelete: boolean;
        reason: string;
      };
    }>;
    recommendations: {
      filesToArchive: number;
      filesToDelete: number;
      potentialSavingsBytes: number;
      potentialSavingsMB: number;
    };
  }> {
    const {
      timeRangeMonths: _timeRangeMonths = 6,
      includeRecommendations = true,
      sortBy = "size",
      sortOrder = "desc",
      limit = 100,
    } = options;

    try {
      // Get all file-based data sources for the user
      const dataSources = await prisma.dataSource.findMany({
        where: {
          isLink: false,
          project: {
            userId,
          },
        },
        include: {
          project: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      });

      const now = new Date();
      let totalSizeBytes = 0;
      let activeFiles = 0;
      let staleFiles = 0;
      let largeFiles = 0;
      let oldFiles = 0;
      let filesToArchive = 0;
      let filesToDelete = 0;
      let potentialSavingsBytes = 0;

      // Analyze each file
      const files = await Promise.all(
        dataSources.map(async (dataSource) => {
          try {
            // Get file metadata from storage
            const storageMetadata = await CloudStorageService.getFileMetadata(
              dataSource.path
            );
            totalSizeBytes += storageMetadata.size;

            // Calculate usage metrics
            const lastAccessed =
              dataSource.updatedAt > dataSource.createdAt
                ? dataSource.updatedAt
                : null;

            const daysSinceLastAccess = lastAccessed
              ? Math.floor(
                  (now.getTime() - lastAccessed.getTime()) /
                    (1000 * 60 * 60 * 24)
                )
              : Math.floor(
                  (now.getTime() - dataSource.createdAt.getTime()) /
                    (1000 * 60 * 60 * 24)
                );

            // Determine access frequency
            let accessFrequency: "high" | "medium" | "low" | "none";
            if (daysSinceLastAccess <= 7) {
              accessFrequency = "high";
              activeFiles++;
            } else if (daysSinceLastAccess <= 30) {
              accessFrequency = "medium";
              activeFiles++;
            } else if (daysSinceLastAccess <= 90) {
              accessFrequency = "low";
            } else {
              accessFrequency = "none";
            }

            const isStale = daysSinceLastAccess > 90;
            if (isStale) staleFiles++;

            const isLarge = storageMetadata.size > 50 * 1024 * 1024; // >50MB
            if (isLarge) largeFiles++;

            const isOld = daysSinceLastAccess > 180; // >6 months
            if (isOld) oldFiles++;

            // Generate recommendations if requested
            let recommendations: FileRecommendation | undefined;
            if (includeRecommendations) {
              let shouldArchive = false;
              let shouldDelete = false;
              let reason = "File is actively used";

              if (daysSinceLastAccess > 365) {
                shouldDelete = true;
                reason = "File has not been accessed in over a year";
                filesToDelete++;
                potentialSavingsBytes += storageMetadata.size;
              } else if (daysSinceLastAccess > 180) {
                shouldArchive = true;
                reason = "File has not been accessed in over 6 months";
                filesToArchive++;
              } else if (
                storageMetadata.size > 100 * 1024 * 1024 &&
                daysSinceLastAccess > 60
              ) {
                shouldArchive = true;
                reason = "Large file (>100MB) with low recent usage";
                filesToArchive++;
              }

              recommendations = {
                shouldArchive,
                shouldDelete,
                reason,
              };
            }

            return {
              id: dataSource.id,
              name: dataSource.name,
              path: dataSource.path,
              size: storageMetadata.size,
              createdAt: dataSource.createdAt,
              lastAccessed,
              daysSinceLastAccess,
              accessFrequency,
              isStale,
              project: dataSource.project,
              recommendations,
            };
          } catch (error) {
            console.warn(`Could not analyze file ${dataSource.path}:`, error);
            return null;
          }
        })
      );

      // Filter out failed analyses and sort
      const validFiles = files.filter(
        (file): file is NonNullable<typeof file> => file !== null
      );

      // Sort files based on criteria
      validFiles.sort((a, b) => {
        let comparison = 0;

        switch (sortBy) {
          case "size":
            comparison = a.size - b.size;
            break;
          case "age":
            comparison = a.createdAt.getTime() - b.createdAt.getTime();
            break;
          case "usage":
            comparison = a.daysSinceLastAccess - b.daysSinceLastAccess;
            break;
          case "name":
            comparison = a.name.localeCompare(b.name);
            break;
        }

        return sortOrder === "desc" ? -comparison : comparison;
      });

      // Apply limit
      const limitedFiles = validFiles.slice(0, limit);

      return {
        summary: {
          totalFiles: validFiles.length,
          totalSizeBytes,
          totalSizeMB: Math.round((totalSizeBytes / (1024 * 1024)) * 100) / 100,
          activeFiles,
          staleFiles,
          largeFiles,
          oldFiles,
        },
        files: limitedFiles,
        recommendations: {
          filesToArchive,
          filesToDelete,
          potentialSavingsBytes,
          potentialSavingsMB:
            Math.round((potentialSavingsBytes / (1024 * 1024)) * 100) / 100,
        },
      };
    } catch (error) {
      console.error("Error getting user file usage analytics:", error);
      throw new Error(
        `Failed to get file usage analytics: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  /**
   * Get project-level file usage analytics
   * Analyzes file usage patterns within a specific project
   */
  static async getProjectFileUsageAnalytics(
    projectId: string,
    userId: string
  ): Promise<{
    project: {
      id: string;
      name: string;
      totalFiles: number;
      totalSizeBytes: number;
      totalSizeMB: number;
    };
    usage: {
      activeFiles: number;
      staleFiles: number;
      averageFileSize: number;
      oldestFile: Date | null;
      newestFile: Date | null;
      lastActivity: Date | null;
    };
    breakdown: {
      bySize: {
        small: number; // <1MB
        medium: number; // 1-10MB
        large: number; // 10-100MB
        xlarge: number; // >100MB
      };
      byAge: {
        recent: number; // <30 days
        moderate: number; // 30-90 days
        old: number; // 90-365 days
        ancient: number; // >365 days
      };
      byType: Array<{
        category: string;
        count: number;
        totalSize: number;
      }>;
    };
  }> {
    try {
      // Verify user owns the project
      const project = await prisma.project.findFirst({
        where: {
          id: projectId,
          userId,
        },
        include: {
          dataSources: {
            where: { isLink: false },
            select: {
              id: true,
              name: true,
              path: true,
              createdAt: true,
              updatedAt: true,
            },
          },
        },
      });

      if (!project) {
        throw new Error("Project not found or access denied");
      }

      if (project.dataSources.length === 0) {
        return {
          project: {
            id: project.id,
            name: project.name,
            totalFiles: 0,
            totalSizeBytes: 0,
            totalSizeMB: 0,
          },
          usage: {
            activeFiles: 0,
            staleFiles: 0,
            averageFileSize: 0,
            oldestFile: null,
            newestFile: null,
            lastActivity: null,
          },
          breakdown: {
            bySize: { small: 0, medium: 0, large: 0, xlarge: 0 },
            byAge: { recent: 0, moderate: 0, old: 0, ancient: 0 },
            byType: [],
          },
        };
      }

      const now = new Date();
      let totalSizeBytes = 0;
      let activeFiles = 0;
      let staleFiles = 0;
      let oldestFile: Date | null = null;
      let newestFile: Date | null = null;
      let lastActivity: Date | null = null;

      const sizeBreakdown = { small: 0, medium: 0, large: 0, xlarge: 0 };
      const ageBreakdown = { recent: 0, moderate: 0, old: 0, ancient: 0 };
      const typeBreakdown: Record<
        string,
        { count: number; totalSize: number }
      > = {};

      // Analyze each file
      for (const dataSource of project.dataSources) {
        try {
          const storageMetadata = await CloudStorageService.getFileMetadata(
            dataSource.path
          );
          totalSizeBytes += storageMetadata.size;

          // Track oldest and newest files
          if (!oldestFile || dataSource.createdAt < oldestFile) {
            oldestFile = dataSource.createdAt;
          }
          if (!newestFile || dataSource.createdAt > newestFile) {
            newestFile = dataSource.createdAt;
          }

          // Track last activity
          const fileActivity =
            dataSource.updatedAt > dataSource.createdAt
              ? dataSource.updatedAt
              : dataSource.createdAt;
          if (!lastActivity || fileActivity > lastActivity) {
            lastActivity = fileActivity;
          }

          // Calculate days since last access
          const daysSinceLastAccess = Math.floor(
            (now.getTime() - fileActivity.getTime()) / (1000 * 60 * 60 * 24)
          );

          // Categorize by activity
          if (daysSinceLastAccess <= 90) {
            activeFiles++;
          } else {
            staleFiles++;
          }

          // Categorize by size
          const sizeMB = storageMetadata.size / (1024 * 1024);
          if (sizeMB < 1) {
            sizeBreakdown.small++;
          } else if (sizeMB < 10) {
            sizeBreakdown.medium++;
          } else if (sizeMB < 100) {
            sizeBreakdown.large++;
          } else {
            sizeBreakdown.xlarge++;
          }

          // Categorize by age
          if (daysSinceLastAccess < 30) {
            ageBreakdown.recent++;
          } else if (daysSinceLastAccess < 90) {
            ageBreakdown.moderate++;
          } else if (daysSinceLastAccess < 365) {
            ageBreakdown.old++;
          } else {
            ageBreakdown.ancient++;
          }

          // Categorize by type
          const category = CloudStorageService.getFileCategory(
            storageMetadata.contentType || "other"
          );
          if (!typeBreakdown[category]) {
            typeBreakdown[category] = { count: 0, totalSize: 0 };
          }
          typeBreakdown[category].count++;
          typeBreakdown[category].totalSize += storageMetadata.size;
        } catch (error) {
          console.warn(`Could not analyze file ${dataSource.path}:`, error);
        }
      }

      const byType = Object.entries(typeBreakdown).map(([category, data]) => ({
        category,
        count: data.count,
        totalSize: data.totalSize,
      }));

      return {
        project: {
          id: project.id,
          name: project.name,
          totalFiles: project.dataSources.length,
          totalSizeBytes,
          totalSizeMB: Math.round((totalSizeBytes / (1024 * 1024)) * 100) / 100,
        },
        usage: {
          activeFiles,
          staleFiles,
          averageFileSize:
            project.dataSources.length > 0
              ? Math.round(totalSizeBytes / project.dataSources.length)
              : 0,
          oldestFile,
          newestFile,
          lastActivity,
        },
        breakdown: {
          bySize: sizeBreakdown,
          byAge: ageBreakdown,
          byType,
        },
      };
    } catch (error) {
      console.error("Error getting project file usage analytics:", error);
      throw new Error(
        `Failed to get project file usage analytics: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  /**
   * Generate file usage report for administrative purposes
   * Provides comprehensive insights for system administrators
   */
  static async generateSystemUsageReport(): Promise<{
    timestamp: Date;
    system: {
      totalUsers: number;
      totalProjects: number;
      totalFiles: number;
      totalSizeBytes: number;
      totalSizeMB: number;
      totalSizeGB: number;
    };
    usage: {
      activeUsers: number;
      activeProjects: number;
      activeFiles: number;
      staleFiles: number;
      orphanedFiles: number;
    };
    topUsers: Array<{
      userId: string;
      userEmail: string | null;
      fileCount: number;
      totalSizeBytes: number;
      totalSizeMB: number;
    }>;
    recommendations: {
      usersNeedingCleanup: number;
      potentialSavingsBytes: number;
      potentialSavingsMB: number;
      potentialSavingsGB: number;
    };
  }> {
    try {
      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      const ninetyDaysAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);

      // Get system totals
      const [totalUsers, totalProjects, totalFiles] = await Promise.all([
        prisma.user.count(),
        prisma.project.count(),
        prisma.dataSource.count({ where: { isLink: false } }),
      ]);

      // Get active users (users with recent activity)
      const activeUsers = await prisma.user.count({
        where: {
          projects: {
            some: {
              OR: [
                { updatedAt: { gte: thirtyDaysAgo } },
                { messages: { some: { createdAt: { gte: thirtyDaysAgo } } } },
                { widgets: { some: { updatedAt: { gte: thirtyDaysAgo } } } },
              ],
            },
          },
        },
      });

      // Get active projects
      const activeProjects = await prisma.project.count({
        where: {
          OR: [
            { updatedAt: { gte: thirtyDaysAgo } },
            { messages: { some: { createdAt: { gte: thirtyDaysAgo } } } },
            { widgets: { some: { updatedAt: { gte: thirtyDaysAgo } } } },
          ],
        },
      });

      // Get active and stale files
      const activeFiles = await prisma.dataSource.count({
        where: {
          isLink: false,
          updatedAt: { gte: ninetyDaysAgo },
        },
      });

      const staleFiles = await prisma.dataSource.count({
        where: {
          isLink: false,
          updatedAt: { lt: ninetyDaysAgo },
        },
      });

      // Get top users by file count and size
      const usersWithFiles = await prisma.user.findMany({
        include: {
          projects: {
            include: {
              dataSources: {
                where: { isLink: false },
                select: {
                  path: true,
                },
              },
            },
          },
        },
      });

      const topUsers = await Promise.all(
        usersWithFiles.map(async (user) => {
          const allFiles = user.projects.flatMap((p) => p.dataSources);
          let totalSizeBytes = 0;

          // Calculate total size for user
          for (const dataSource of allFiles) {
            try {
              const metadata = await CloudStorageService.getFileMetadata(
                dataSource.path
              );
              totalSizeBytes += metadata.size;
            } catch (error) {
              console.warn(
                `Could not get metadata for file: ${dataSource.path}`
              );
            }
          }

          return {
            userId: user.id,
            userEmail: user.email,
            fileCount: allFiles.length,
            totalSizeBytes,
            totalSizeMB:
              Math.round((totalSizeBytes / (1024 * 1024)) * 100) / 100,
          };
        })
      );

      // Sort by file count and take top 10
      topUsers.sort((a, b) => b.fileCount - a.fileCount);
      const topUsersList = topUsers.slice(0, 10);

      // Calculate system totals
      const systemTotalSizeBytes = topUsers.reduce(
        (sum, user) => sum + user.totalSizeBytes,
        0
      );
      const systemTotalSizeMB =
        Math.round((systemTotalSizeBytes / (1024 * 1024)) * 100) / 100;
      const systemTotalSizeGB =
        Math.round((systemTotalSizeBytes / (1024 * 1024 * 1024)) * 100) / 100;

      // Calculate recommendations
      const usersNeedingCleanup = topUsers.filter(
        (user) => user.totalSizeMB > 500 || user.fileCount > 50
      ).length;

      // Estimate potential savings (files older than 1 year)
      const oneYearAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
      const oldDataSources = await prisma.dataSource.findMany({
        where: {
          isLink: false,
          updatedAt: { lt: oneYearAgo },
        },
        select: { path: true },
      });

      let potentialSavingsBytes = 0;
      for (const dataSource of oldDataSources) {
        try {
          const metadata = await CloudStorageService.getFileMetadata(
            dataSource.path
          );
          potentialSavingsBytes += metadata.size;
        } catch (error) {
          console.warn(
            `Could not get metadata for old file: ${dataSource.path}`
          );
        }
      }

      return {
        timestamp: now,
        system: {
          totalUsers,
          totalProjects,
          totalFiles,
          totalSizeBytes: systemTotalSizeBytes,
          totalSizeMB: systemTotalSizeMB,
          totalSizeGB: systemTotalSizeGB,
        },
        usage: {
          activeUsers,
          activeProjects,
          activeFiles,
          staleFiles,
          orphanedFiles: 0, // Would need to implement system-wide orphaned file detection
        },
        topUsers: topUsersList,
        recommendations: {
          usersNeedingCleanup,
          potentialSavingsBytes,
          potentialSavingsMB:
            Math.round((potentialSavingsBytes / (1024 * 1024)) * 100) / 100,
          potentialSavingsGB:
            Math.round((potentialSavingsBytes / (1024 * 1024 * 1024)) * 100) /
            100,
        },
      };
    } catch (error) {
      console.error("Error generating system usage report:", error);
      throw new Error(
        `Failed to generate system usage report: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }
}
