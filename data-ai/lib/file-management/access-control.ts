import { CloudStorageService } from "@/lib/storage/google-cloud";
import { DataSourceRepository } from "@/lib/repositories/data-source";
import { ProjectRepository } from "@/lib/repositories/project";
import { prisma } from "@/lib/db";

/**
 * File Access Control Service
 * Handles file permissions, access validation, and security checks
 * Requirements: 5.4, 5.5
 */
export class FileAccessControlService {
  /**
   * Check if a user has permission to access a specific file
   * Validates ownership through project hierarchy
   */
  static async validateFileAccess(
    filePath: string,
    userId: string,
    operation: "read" | "write" | "delete" = "read"
  ): Promise<{
    allowed: boolean;
    reason?: string;
    dataSource?: any;
    project?: any;
  }> {
    try {
      // Find the data source by file path
      const dataSource = await prisma.dataSource.findFirst({
        where: {
          path: filePath,
          isLink: false, // Only check file-based data sources
        },
        include: {
          project: {
            select: {
              id: true,
              name: true,
              userId: true,
              sharedWith: true,
            },
          },
        },
      });

      if (!dataSource) {
        return {
          allowed: false,
          reason:
            "File not found in database or is not a file-based data source",
        };
      }

      // Check if user is the owner
      if (dataSource.project.userId === userId) {
        return {
          allowed: true,
          dataSource,
          project: dataSource.project,
        };
      }

      // Check if user has shared access (for read operations only)
      if (
        operation === "read" &&
        dataSource.project.sharedWith.includes(userId)
      ) {
        return {
          allowed: true,
          dataSource,
          project: dataSource.project,
        };
      }

      // Check if user has shared access via email (if user email is in sharedWith)
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { email: true },
      });

      if (
        operation === "read" &&
        user?.email &&
        dataSource.project.sharedWith.includes(user.email)
      ) {
        return {
          allowed: true,
          dataSource,
          project: dataSource.project,
        };
      }

      return {
        allowed: false,
        reason: `User does not have ${operation} permission for this file`,
        dataSource,
        project: dataSource.project,
      };
    } catch (error) {
      console.error("Error validating file access:", error);
      return {
        allowed: false,
        reason: `Error validating access: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
      };
    }
  }

  /**
   * Generate a secure, time-limited access URL for a file
   * Validates permissions before generating the URL
   */
  static async generateSecureFileUrl(
    filePath: string,
    userId: string,
    expiresInMinutes: number = 60
  ): Promise<{
    success: boolean;
    url?: string;
    error?: string;
    expiresAt?: Date;
  }> {
    try {
      // Validate access first
      const accessCheck = await this.validateFileAccess(
        filePath,
        userId,
        "read"
      );

      if (!accessCheck.allowed) {
        return {
          success: false,
          error: accessCheck.reason || "Access denied",
        };
      }

      // Verify file exists in storage
      const fileExists = await CloudStorageService.fileExists(filePath);
      if (!fileExists) {
        return {
          success: false,
          error: "File does not exist in storage",
        };
      }

      // Generate signed URL
      const signedUrl = await CloudStorageService.getSignedUrl(
        filePath,
        expiresInMinutes
      );
      const expiresAt = new Date(Date.now() + expiresInMinutes * 60 * 1000);

      // Log access for audit trail
      console.log(`Generated secure URL for file access`, {
        userId,
        filePath,
        projectId: accessCheck.project?.id,
        expiresAt,
        operation: "read",
      });

      return {
        success: true,
        url: signedUrl,
        expiresAt,
      };
    } catch (error) {
      console.error("Error generating secure file URL:", error);
      return {
        success: false,
        error: `Failed to generate secure URL: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
      };
    }
  }

  /**
   * Validate file upload permissions for a project
   * Checks project ownership, storage quotas, and file limits
   */
  static async validateUploadPermissions(
    projectId: string,
    userId: string,
    fileSize: number,
    fileName: string
  ): Promise<{
    allowed: boolean;
    reason?: string;
    quotaInfo?: {
      currentUsage: number;
      maxQuota: number;
      remainingBytes: number;
      fileCount: number;
      maxFiles: number;
    };
  }> {
    try {
      // Check if user owns the project
      const project = await ProjectRepository.findByIdAndUserId(
        projectId,
        userId
      );
      if (!project) {
        return {
          allowed: false,
          reason:
            "Project not found or you do not have permission to upload files to this project",
        };
      }

      // Check project file limits
      const maxFilesPerProject = 100; // Configurable limit
      if (project.sourcesCount >= maxFilesPerProject) {
        return {
          allowed: false,
          reason: `Project has reached the maximum limit of ${maxFilesPerProject} data sources`,
        };
      }

      // Check user storage quota
      const userStorageUsage = await CloudStorageService.getStorageUsage(
        `${userId}/`
      );
      const maxStorageBytes = 1024 * 1024 * 1024; // 1GB per user (configurable)
      const remainingBytes = maxStorageBytes - userStorageUsage.totalSizeBytes;

      if (fileSize > remainingBytes) {
        return {
          allowed: false,
          reason: `Storage quota exceeded. Current usage: ${
            userStorageUsage.totalSizeMB
          }MB, file size: ${
            Math.round((fileSize / (1024 * 1024)) * 100) / 100
          }MB, remaining: ${
            Math.round((remainingBytes / (1024 * 1024)) * 100) / 100
          }MB`,
          quotaInfo: {
            currentUsage: userStorageUsage.totalSizeBytes,
            maxQuota: maxStorageBytes,
            remainingBytes,
            fileCount: userStorageUsage.fileCount,
            maxFiles: maxFilesPerProject,
          },
        };
      }

      // Check for duplicate file names in the project
      const existingFile = await DataSourceRepository.existsByPath(
        projectId,
        fileName
      );
      if (existingFile) {
        return {
          allowed: false,
          reason: "A file with this name already exists in the project",
        };
      }

      return {
        allowed: true,
        quotaInfo: {
          currentUsage: userStorageUsage.totalSizeBytes,
          maxQuota: maxStorageBytes,
          remainingBytes,
          fileCount: userStorageUsage.fileCount,
          maxFiles: maxFilesPerProject,
        },
      };
    } catch (error) {
      console.error("Error validating upload permissions:", error);
      return {
        allowed: false,
        reason: `Error validating permissions: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
      };
    }
  }

  /**
   * Check if a user can delete a specific file
   * Only file owners can delete files
   */
  static async validateDeletePermissions(
    filePath: string,
    userId: string
  ): Promise<{
    allowed: boolean;
    reason?: string;
    dataSource?: any;
    project?: any;
  }> {
    return this.validateFileAccess(filePath, userId, "delete");
  }

  /**
   * Get all files accessible to a user (owned + shared)
   * Used for file listing and management interfaces
   */
  static async getUserAccessibleFiles(
    userId: string,
    options: {
      includeShared?: boolean;
      projectId?: string;
      limit?: number;
      offset?: number;
    } = {}
  ): Promise<{
    files: Array<{
      id: string;
      name: string;
      path: string;
      size?: number;
      createdAt: Date;
      project: {
        id: string;
        name: string;
        isOwner: boolean;
        isShared: boolean;
      };
      permissions: {
        canRead: boolean;
        canWrite: boolean;
        canDelete: boolean;
      };
    }>;
    totalCount: number;
    hasMore: boolean;
  }> {
    const { includeShared = true, projectId, limit = 50, offset = 0 } = options;

    try {
      // Get user email for shared file checking
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { email: true },
      });

      // Build where clause for projects
      const projectWhere: any = {
        OR: [
          { userId }, // User owns the project
        ],
      };

      // Add shared projects if requested
      if (includeShared && user?.email) {
        projectWhere.OR.push(
          { sharedWith: { has: userId } },
          { sharedWith: { has: user.email } }
        );
      }

      // Add specific project filter if provided
      if (projectId) {
        projectWhere.id = projectId;
      }

      // Get total count
      const totalCount = await prisma.dataSource.count({
        where: {
          isLink: false,
          project: projectWhere,
        },
      });

      // Get files with pagination
      const dataSources = await prisma.dataSource.findMany({
        where: {
          isLink: false,
          project: projectWhere,
        },
        include: {
          project: {
            select: {
              id: true,
              name: true,
              userId: true,
              sharedWith: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        take: limit,
        skip: offset,
      });

      // Enrich with file metadata and permissions
      const files = await Promise.all(
        dataSources.map(async (dataSource) => {
          const isOwner = dataSource.project.userId === userId;
          const isShared =
            !isOwner &&
            (dataSource.project.sharedWith.includes(userId) ||
              (user?.email &&
                dataSource.project.sharedWith.includes(user.email)));

          // Get file size from storage metadata
          let size: number | undefined;
          try {
            const metadata = await CloudStorageService.getFileMetadata(
              dataSource.path
            );
            size = metadata.size;
          } catch (error) {
            console.warn(`Could not get metadata for file: ${dataSource.path}`);
          }

          return {
            id: dataSource.id,
            name: dataSource.name,
            path: dataSource.path,
            size,
            createdAt: dataSource.createdAt,
            project: {
              id: dataSource.project.id,
              name: dataSource.project.name,
              isOwner,
              isShared,
            },
            permissions: {
              canRead: true, // If file is in results, user can read it
              canWrite: isOwner, // Only owners can modify
              canDelete: isOwner, // Only owners can delete
            },
          };
        })
      );

      return {
        files,
        totalCount,
        hasMore: offset + files.length < totalCount,
      };
    } catch (error) {
      console.error("Error getting user accessible files:", error);
      throw new Error(
        `Failed to get accessible files: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  /**
   * Audit file access for security monitoring
   * Logs file access attempts for security analysis
   */
  static async auditFileAccess(
    filePath: string,
    userId: string,
    operation: "read" | "write" | "delete",
    success: boolean,
    userAgent?: string,
    ipAddress?: string
  ): Promise<void> {
    try {
      // Get file and project information
      const dataSource = await prisma.dataSource.findFirst({
        where: { path: filePath },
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

      // Log the access attempt
      const auditLog = {
        timestamp: new Date().toISOString(),
        userId,
        filePath,
        fileName: dataSource?.name || "Unknown",
        projectId: dataSource?.project.id || "Unknown",
        projectName: dataSource?.project.name || "Unknown",
        projectOwnerId: dataSource?.project.userId || "Unknown",
        operation,
        success,
        userAgent: userAgent || "Unknown",
        ipAddress: ipAddress || "Unknown",
        isOwner: dataSource?.project.userId === userId,
      };

      // In a production environment, this would be sent to a logging service
      // For now, we'll log to console with structured format
      console.log("FILE_ACCESS_AUDIT", JSON.stringify(auditLog));

      // If this was a failed access attempt, log it as a security event
      if (!success) {
        console.warn("SECURITY_EVENT: Unauthorized file access attempt", {
          userId,
          filePath,
          operation,
          timestamp: auditLog.timestamp,
        });
      }
    } catch (error) {
      console.error("Error auditing file access:", error);
      // Don't throw error here as audit logging shouldn't break the main operation
    }
  }

  /**
   * Get file access permissions summary for a user
   * Useful for admin interfaces and user dashboards
   */
  static async getFileAccessSummary(userId: string): Promise<{
    ownedFiles: number;
    sharedFiles: number;
    totalAccessibleFiles: number;
    storageUsed: {
      bytes: number;
      mb: number;
      percentage: number;
    };
    recentAccess: Array<{
      fileName: string;
      projectName: string;
      lastAccessed: Date;
      accessType: "owned" | "shared";
    }>;
    permissions: {
      canUpload: boolean;
      canDelete: boolean;
      maxStorageBytes: number;
      maxFilesPerProject: number;
    };
  }> {
    try {
      // Get user email for shared file checking
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { email: true },
      });

      // Count owned files
      const ownedFiles = await prisma.dataSource.count({
        where: {
          isLink: false,
          project: {
            userId,
          },
        },
      });

      // Count shared files
      let sharedFiles = 0;
      if (user?.email) {
        sharedFiles = await prisma.dataSource.count({
          where: {
            isLink: false,
            project: {
              userId: { not: userId },
              OR: [
                { sharedWith: { has: userId } },
                { sharedWith: { has: user.email } },
              ],
            },
          },
        });
      }

      // Get storage usage
      const storageUsage = await CloudStorageService.getStorageUsage(
        `${userId}/`
      );
      const maxStorageBytes = 1024 * 1024 * 1024; // 1GB
      const storagePercentage = Math.round(
        (storageUsage.totalSizeBytes / maxStorageBytes) * 100
      );

      // Get recent file access (approximated by recent data sources)
      const recentDataSources = await prisma.dataSource.findMany({
        where: {
          isLink: false,
          OR: [
            {
              project: {
                userId,
              },
            },
            ...(user?.email
              ? [
                  {
                    project: {
                      userId: { not: userId },
                      OR: [
                        { sharedWith: { has: userId } },
                        { sharedWith: { has: user.email } },
                      ],
                    },
                  },
                ]
              : []),
          ],
        },
        include: {
          project: {
            select: {
              name: true,
              userId: true,
            },
          },
        },
        orderBy: {
          updatedAt: "desc",
        },
        take: 10,
      });

      const recentAccess = recentDataSources.map((ds) => ({
        fileName: ds.name,
        projectName: ds.project.name,
        lastAccessed: ds.updatedAt,
        accessType:
          ds.project.userId === userId
            ? ("owned" as const)
            : ("shared" as const),
      }));

      return {
        ownedFiles,
        sharedFiles,
        totalAccessibleFiles: ownedFiles + sharedFiles,
        storageUsed: {
          bytes: storageUsage.totalSizeBytes,
          mb: storageUsage.totalSizeMB,
          percentage: storagePercentage,
        },
        recentAccess,
        permissions: {
          canUpload: storageUsage.totalSizeBytes < maxStorageBytes,
          canDelete: true, // Users can always delete their own files
          maxStorageBytes,
          maxFilesPerProject: 100,
        },
      };
    } catch (error) {
      console.error("Error getting file access summary:", error);
      throw new Error(
        `Failed to get file access summary: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  /**
   * Validate bulk file operations
   * Checks permissions for multiple files at once
   */
  static async validateBulkFileOperation(
    filePaths: string[],
    userId: string,
    operation: "read" | "write" | "delete"
  ): Promise<{
    allowed: string[];
    denied: Array<{
      filePath: string;
      reason: string;
    }>;
    summary: {
      totalFiles: number;
      allowedCount: number;
      deniedCount: number;
    };
  }> {
    const allowed: string[] = [];
    const denied: Array<{ filePath: string; reason: string }> = [];

    try {
      // Check each file in parallel
      const results = await Promise.allSettled(
        filePaths.map(async (filePath) => {
          const accessCheck = await this.validateFileAccess(
            filePath,
            userId,
            operation
          );
          return { filePath, accessCheck };
        })
      );

      // Process results
      results.forEach((result) => {
        if (result.status === "fulfilled") {
          const { filePath, accessCheck } = result.value;
          if (accessCheck.allowed) {
            allowed.push(filePath);
          } else {
            denied.push({
              filePath,
              reason: accessCheck.reason || "Access denied",
            });
          }
        } else {
          // Handle promise rejection
          denied.push({
            filePath: "Unknown",
            reason: `Error checking access: ${result.reason}`,
          });
        }
      });

      return {
        allowed,
        denied,
        summary: {
          totalFiles: filePaths.length,
          allowedCount: allowed.length,
          deniedCount: denied.length,
        },
      };
    } catch (error) {
      console.error("Error validating bulk file operation:", error);
      throw new Error(
        `Failed to validate bulk operation: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }
}
