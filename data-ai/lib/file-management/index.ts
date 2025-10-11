/**
 * File Management Service - Main Entry Point
 * Provides a unified interface for all file management operations
 * Requirements: 5.4, 5.5
 */

export { FileCleanupService } from "./cleanup";
export { FileAccessControlService } from "./access-control";
export { FileUsageTrackingService } from "./usage-tracking";
export { ScheduledFileCleanupService } from "./scheduled-cleanup";

import { FileCleanupService } from "./cleanup";
import { FileAccessControlService } from "./access-control";
import { FileUsageTrackingService } from "./usage-tracking";
import { ScheduledFileCleanupService } from "./scheduled-cleanup";

/**
 * Unified File Management Service
 * Combines all file management capabilities into a single interface
 */
export class FileManagementService {
  // Re-export all services for convenience
  static readonly Cleanup = FileCleanupService;
  static readonly AccessControl = FileAccessControlService;
  static readonly UsageTracking = FileUsageTrackingService;
  static readonly ScheduledCleanup = ScheduledFileCleanupService;

  /**
   * Comprehensive file deletion with cleanup and audit trail
   * Combines access control, cleanup, and usage tracking
   */
  static async deleteFileSecurely(
    dataSourceId: string,
    userId: string,
    metadata?: {
      userAgent?: string;
      ipAddress?: string;
      reason?: string;
    }
  ): Promise<{
    success: boolean;
    deletedFile?: string;
    error?: string;
    auditTrail: {
      timestamp: Date;
      operation: "delete";
      userId: string;
      success: boolean;
      reason?: string;
    };
  }> {
    const auditTrail = {
      timestamp: new Date(),
      operation: "delete" as const,
      userId,
      success: false,
      reason: metadata?.reason,
    };

    try {
      // Delete the file with cleanup
      const result = await FileCleanupService.deleteDataSourceWithFile(
        dataSourceId,
        userId
      );

      auditTrail.success = result.success;

      // Track the deletion event
      if (result.success && result.deletedFile) {
        await FileUsageTrackingService.trackFileAccess(
          result.deletedFile,
          userId,
          "reference", // Track as reference since file is being deleted
          {
            userAgent: metadata?.userAgent,
            ipAddress: metadata?.ipAddress,
            sessionId: `delete_${Date.now()}`,
          }
        );

        // Audit the file access for security monitoring
        await FileAccessControlService.auditFileAccess(
          result.deletedFile,
          userId,
          "delete",
          true,
          metadata?.userAgent,
          metadata?.ipAddress
        );
      }

      return {
        ...result,
        auditTrail,
      };
    } catch (error) {
      auditTrail.success = false;
      console.error("Error in secure file deletion:", error);

      return {
        success: false,
        error:
          error instanceof Error ? error.message : "Unknown error occurred",
        auditTrail,
      };
    }
  }

  /**
   * Comprehensive file access with security checks and usage tracking
   * Validates permissions and tracks access for analytics
   */
  static async accessFileSecurely(
    filePath: string,
    userId: string,
    accessType: "view" | "download" | "reference" | "ai_processing" = "view",
    metadata?: {
      userAgent?: string;
      ipAddress?: string;
      projectId?: string;
      widgetId?: string;
      sessionId?: string;
    }
  ): Promise<{
    success: boolean;
    url?: string;
    expiresAt?: Date;
    error?: string;
    permissions: {
      canRead: boolean;
      canWrite: boolean;
      canDelete: boolean;
    };
  }> {
    try {
      // Validate access permissions
      const accessCheck = await FileAccessControlService.validateFileAccess(
        filePath,
        userId,
        "read"
      );

      if (!accessCheck.allowed) {
        // Audit failed access attempt
        await FileAccessControlService.auditFileAccess(
          filePath,
          userId,
          "read",
          false,
          metadata?.userAgent,
          metadata?.ipAddress
        );

        return {
          success: false,
          error: accessCheck.reason || "Access denied",
          permissions: {
            canRead: false,
            canWrite: false,
            canDelete: false,
          },
        };
      }

      // Generate secure URL
      const urlResult = await FileAccessControlService.generateSecureFileUrl(
        filePath,
        userId,
        60 // 1 hour expiry
      );

      if (!urlResult.success) {
        return {
          success: false,
          error: urlResult.error,
          permissions: {
            canRead: true,
            canWrite: accessCheck.project?.userId === userId,
            canDelete: accessCheck.project?.userId === userId,
          },
        };
      }

      // Track successful access
      await FileUsageTrackingService.trackFileAccess(
        filePath,
        userId,
        accessType,
        {
          userAgent: metadata?.userAgent,
          ipAddress: metadata?.ipAddress,
          projectId: metadata?.projectId || accessCheck.project?.id,
          widgetId: metadata?.widgetId,
          sessionId: metadata?.sessionId,
        }
      );

      // Audit successful access
      await FileAccessControlService.auditFileAccess(
        filePath,
        userId,
        "read",
        true,
        metadata?.userAgent,
        metadata?.ipAddress
      );

      return {
        success: true,
        url: urlResult.url,
        expiresAt: urlResult.expiresAt,
        permissions: {
          canRead: true,
          canWrite: accessCheck.project?.userId === userId,
          canDelete: accessCheck.project?.userId === userId,
        },
      };
    } catch (error) {
      console.error("Error in secure file access:", error);
      return {
        success: false,
        error:
          error instanceof Error ? error.message : "Unknown error occurred",
        permissions: {
          canRead: false,
          canWrite: false,
          canDelete: false,
        },
      };
    }
  }

  /**
   * Comprehensive cleanup operation with analytics and reporting
   * Performs cleanup and provides detailed reporting
   */
  static async performComprehensiveCleanup(
    userId: string,
    options: {
      dryRun?: boolean;
      maxAgeMonths?: number;
      maxSizeMB?: number;
      includeOrphaned?: boolean;
      includeUnusedProjects?: boolean;
    } = {}
  ): Promise<{
    success: boolean;
    summary: {
      filesAnalyzed: number;
      filesDeleted: number;
      orphanedFilesDeleted: number;
      totalSizeFreed: number;
      totalSizeFreedMB: number;
    };
    details: {
      orphanedCleanup: {
        cleanedCount: number;
        totalSizeFreed: number;
        errors: string[];
      };
      scheduledCleanup: {
        candidates: Array<{
          filePath: string;
          fileName: string;
          projectName: string;
          reason: string;
          sizeBytes: number;
        }>;
        totalSizeBytes: number;
      };
    };
    recommendations: {
      nextCleanupDate: Date;
      potentialSavings: number;
      actionItems: string[];
    };
    error?: string;
  }> {
    const { dryRun = false } = options;

    try {
      // Step 1: Clean up orphaned files
      let orphanedCleanup = {
        cleanedCount: 0,
        totalSizeFreed: 0,
        errors: [] as string[],
      };

      if (!dryRun) {
        orphanedCleanup = await FileCleanupService.cleanupOrphanedFilesForUser(
          userId
        );
      } else {
        // For dry run, just identify orphaned files
        const { orphanedFiles, totalSize } =
          await FileCleanupService.findOrphanedFilesForUser(userId);
        orphanedCleanup = {
          cleanedCount: orphanedFiles.length,
          totalSizeFreed: totalSize,
          errors: [],
        };
      }

      // Step 2: Identify files for scheduled cleanup
      const scheduledCleanup =
        await FileCleanupService.identifyFilesForScheduledCleanup(
          userId,
          options
        );

      // Step 3: Get usage analytics for recommendations
      const usageAnalytics =
        await FileUsageTrackingService.getUserFileUsageAnalytics(userId, {
          includeRecommendations: true,
          timeRangeMonths: options.maxAgeMonths || 12,
        });

      // Generate recommendations
      const nextCleanupDate = new Date();
      nextCleanupDate.setMonth(nextCleanupDate.getMonth() + 3); // Recommend cleanup every 3 months

      const actionItems: string[] = [];
      if (scheduledCleanup.candidates.length > 0) {
        actionItems.push(
          `Review ${scheduledCleanup.candidates.length} files identified for cleanup`
        );
      }
      if (usageAnalytics.summary.staleFiles > 0) {
        actionItems.push(
          `Consider archiving ${usageAnalytics.summary.staleFiles} stale files`
        );
      }
      if (usageAnalytics.summary.largeFiles > 5) {
        actionItems.push(
          `Review ${usageAnalytics.summary.largeFiles} large files for optimization`
        );
      }
      if (orphanedCleanup.cleanedCount > 0) {
        actionItems.push(
          `${orphanedCleanup.cleanedCount} orphaned files were cleaned up`
        );
      }

      const totalFilesDeleted = orphanedCleanup.cleanedCount;
      const totalSizeFreed = orphanedCleanup.totalSizeFreed;

      return {
        success: true,
        summary: {
          filesAnalyzed: usageAnalytics.summary.totalFiles,
          filesDeleted: totalFilesDeleted,
          orphanedFilesDeleted: orphanedCleanup.cleanedCount,
          totalSizeFreed,
          totalSizeFreedMB:
            Math.round((totalSizeFreed / (1024 * 1024)) * 100) / 100,
        },
        details: {
          orphanedCleanup,
          scheduledCleanup,
        },
        recommendations: {
          nextCleanupDate,
          potentialSavings: scheduledCleanup.totalSizeBytes,
          actionItems,
        },
      };
    } catch (error) {
      console.error("Error in comprehensive cleanup:", error);
      return {
        success: false,
        summary: {
          filesAnalyzed: 0,
          filesDeleted: 0,
          orphanedFilesDeleted: 0,
          totalSizeFreed: 0,
          totalSizeFreedMB: 0,
        },
        details: {
          orphanedCleanup: {
            cleanedCount: 0,
            totalSizeFreed: 0,
            errors: [],
          },
          scheduledCleanup: {
            candidates: [],
            totalSizeBytes: 0,
          },
        },
        recommendations: {
          nextCleanupDate: new Date(),
          potentialSavings: 0,
          actionItems: [],
        },
        error:
          error instanceof Error ? error.message : "Unknown error occurred",
      };
    }
  }

  /**
   * Get comprehensive file management dashboard data
   * Provides all information needed for a file management UI
   */
  static async getFileManagementDashboard(userId: string): Promise<{
    overview: {
      totalFiles: number;
      totalSizeBytes: number;
      totalSizeMB: number;
      storageQuotaUsed: number;
      storageQuotaPercentage: number;
    };
    usage: {
      activeFiles: number;
      staleFiles: number;
      orphanedFiles: number;
      largeFiles: number;
      oldFiles: number;
    };
    recommendations: {
      filesToArchive: number;
      filesToDelete: number;
      potentialSavingsBytes: number;
      potentialSavingsMB: number;
      nextCleanupRecommended: Date;
    };
    recentActivity: Array<{
      fileName: string;
      projectName: string;
      lastAccessed: Date;
      accessType: "owned" | "shared";
    }>;
    topFiles: Array<{
      name: string;
      size: number;
      project: string;
      lastAccessed: Date | null;
      recommendations: string[];
    }>;
  }> {
    try {
      // Get usage analytics
      const usageAnalytics =
        await FileUsageTrackingService.getUserFileUsageAnalytics(userId, {
          includeRecommendations: true,
          sortBy: "size",
          sortOrder: "desc",
          limit: 10,
        });

      // Get access summary
      const accessSummary = await FileAccessControlService.getFileAccessSummary(
        userId
      );

      // Get orphaned files count
      const { orphanedFiles } =
        await FileCleanupService.findOrphanedFilesForUser(userId);

      // Calculate next cleanup recommendation (every 3 months)
      const nextCleanupRecommended = new Date();
      nextCleanupRecommended.setMonth(nextCleanupRecommended.getMonth() + 3);

      // Prepare top files with recommendations
      const topFiles = usageAnalytics.files.slice(0, 10).map((file) => {
        const recommendations: string[] = [];

        if (file.recommendations?.shouldDelete) {
          recommendations.push(
            "Consider deleting - not accessed in over a year"
          );
        } else if (file.recommendations?.shouldArchive) {
          recommendations.push("Consider archiving - low recent usage");
        }

        if (file.size > 100 * 1024 * 1024) {
          recommendations.push("Large file - review if still needed");
        }

        if (file.isStale) {
          recommendations.push("Stale file - not accessed recently");
        }

        return {
          name: file.name,
          size: file.size,
          project: file.project.name,
          lastAccessed: file.lastAccessed,
          recommendations,
        };
      });

      return {
        overview: {
          totalFiles: usageAnalytics.summary.totalFiles,
          totalSizeBytes: usageAnalytics.summary.totalSizeBytes,
          totalSizeMB: usageAnalytics.summary.totalSizeMB,
          storageQuotaUsed: accessSummary.storageUsed.bytes,
          storageQuotaPercentage: accessSummary.storageUsed.percentage,
        },
        usage: {
          activeFiles: usageAnalytics.summary.activeFiles,
          staleFiles: usageAnalytics.summary.staleFiles,
          orphanedFiles: orphanedFiles.length,
          largeFiles: usageAnalytics.summary.largeFiles,
          oldFiles: usageAnalytics.summary.oldFiles,
        },
        recommendations: {
          filesToArchive: usageAnalytics.recommendations.filesToArchive,
          filesToDelete: usageAnalytics.recommendations.filesToDelete,
          potentialSavingsBytes:
            usageAnalytics.recommendations.potentialSavingsBytes,
          potentialSavingsMB: usageAnalytics.recommendations.potentialSavingsMB,
          nextCleanupRecommended,
        },
        recentActivity: accessSummary.recentAccess,
        topFiles,
      };
    } catch (error) {
      console.error("Error getting file management dashboard:", error);
      throw new Error(
        `Failed to get file management dashboard: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  /**
   * Validate system health for file management
   * Checks for inconsistencies and potential issues
   */
  static async validateSystemHealth(userId?: string): Promise<{
    healthy: boolean;
    issues: Array<{
      severity: "low" | "medium" | "high" | "critical";
      category: "storage" | "database" | "permissions" | "performance";
      description: string;
      recommendation: string;
    }>;
    summary: {
      totalIssues: number;
      criticalIssues: number;
      highIssues: number;
      mediumIssues: number;
      lowIssues: number;
    };
  }> {
    const issues: Array<{
      severity: "low" | "medium" | "high" | "critical";
      category: "storage" | "database" | "permissions" | "performance";
      description: string;
      recommendation: string;
    }> = [];

    try {
      // Check storage bucket access
      const bucketValidation = await CloudStorageService.validateBucketAccess();
      if (!bucketValidation.valid) {
        issues.push({
          severity: "critical",
          category: "storage",
          description: `Storage bucket access failed: ${bucketValidation.error}`,
          recommendation:
            "Check Google Cloud Storage configuration and permissions",
        });
      }

      // If specific user provided, check their file integrity
      if (userId) {
        const integrityCheck = await FileCleanupService.validateFileIntegrity(
          userId
        );

        if (integrityCheck.summary.missingInStorage > 0) {
          issues.push({
            severity: "high",
            category: "database",
            description: `${integrityCheck.summary.missingInStorage} files exist in database but not in storage`,
            recommendation: "Run database cleanup to remove orphaned records",
          });
        }

        if (integrityCheck.summary.orphanedInStorage > 0) {
          issues.push({
            severity: "medium",
            category: "storage",
            description: `${integrityCheck.summary.orphanedInStorage} files exist in storage but not in database`,
            recommendation: "Run orphaned file cleanup to remove unused files",
          });
        }

        if (integrityCheck.summary.metadataMismatches > 0) {
          issues.push({
            severity: "low",
            category: "database",
            description: `${integrityCheck.summary.metadataMismatches} files have metadata mismatches`,
            recommendation: "Review and update file metadata for consistency",
          });
        }

        // Check storage usage
        const usageStats = await FileCleanupService.getUserFileUsageStats(
          userId
        );
        const storagePercentage =
          (usageStats.totalSizeBytes / (1024 * 1024 * 1024)) * 100; // Assuming 1GB limit

        if (storagePercentage > 90) {
          issues.push({
            severity: "high",
            category: "storage",
            description: `User storage usage is ${Math.round(
              storagePercentage
            )}% of quota`,
            recommendation:
              "User should clean up old files or increase storage quota",
          });
        } else if (storagePercentage > 75) {
          issues.push({
            severity: "medium",
            category: "storage",
            description: `User storage usage is ${Math.round(
              storagePercentage
            )}% of quota`,
            recommendation: "Consider cleaning up old files to free space",
          });
        }

        if (usageStats.orphanedFiles > 10) {
          issues.push({
            severity: "medium",
            category: "storage",
            description: `${usageStats.orphanedFiles} orphaned files found`,
            recommendation: "Run orphaned file cleanup to free storage space",
          });
        }
      }

      // Count issues by severity
      const summary = {
        totalIssues: issues.length,
        criticalIssues: issues.filter((i) => i.severity === "critical").length,
        highIssues: issues.filter((i) => i.severity === "high").length,
        mediumIssues: issues.filter((i) => i.severity === "medium").length,
        lowIssues: issues.filter((i) => i.severity === "low").length,
      };

      const healthy = summary.criticalIssues === 0 && summary.highIssues === 0;

      return {
        healthy,
        issues,
        summary,
      };
    } catch (error) {
      console.error("Error validating system health:", error);

      issues.push({
        severity: "critical",
        category: "performance",
        description: `System health check failed: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
        recommendation:
          "Check system logs and investigate the underlying issue",
      });

      return {
        healthy: false,
        issues,
        summary: {
          totalIssues: issues.length,
          criticalIssues: 1,
          highIssues: 0,
          mediumIssues: 0,
          lowIssues: 0,
        },
      };
    }
  }
}
