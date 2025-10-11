import { FileManagementService } from "./index";
import { prisma } from "@/lib/db";

const INTEGRITY_ISSUE_TYPES = [
  "missing_in_storage",
  "missing_in_database",
  "metadata_mismatch",
] as const;

type IntegrityIssueType = typeof INTEGRITY_ISSUE_TYPES[number];

function isIntegrityIssueType(value: string): value is IntegrityIssueType {
  return (INTEGRITY_ISSUE_TYPES as readonly string[]).includes(value);
}

/**
 * Scheduled File Cleanup Service
 * Handles automated file cleanup operations that can be run on a schedule
 * Requirements: 5.4, 5.5
 */
export class ScheduledFileCleanupService {
  /**
   * Run system-wide cleanup for all users
   * This should be run periodically (e.g., weekly) to maintain system health
   */
  static async runSystemWideCleanup(
    options: {
      dryRun?: boolean;
      maxAgeMonths?: number;
      maxSizeMB?: number;
      batchSize?: number;
      maxExecutionTimeMs?: number;
    } = {}
  ): Promise<{
    success: boolean;
    summary: {
      usersProcessed: number;
      totalFilesDeleted: number;
      totalSizeFreedBytes: number;
      totalSizeFreedMB: number;
      totalSizeFreedGB: number;
      executionTimeMs: number;
      errors: string[];
    };
    userResults: Array<{
      userId: string;
      userEmail: string | null;
      filesDeleted: number;
      sizeFreedBytes: number;
      success: boolean;
      error?: string;
    }>;
  }> {
    const startTime = Date.now();
    const {
      dryRun = false,
      maxAgeMonths = 12,
      maxSizeMB = 100,
      batchSize = 10,
      maxExecutionTimeMs = 30 * 60 * 1000, // 30 minutes
    } = options;

    const summary = {
      usersProcessed: 0,
      totalFilesDeleted: 0,
      totalSizeFreedBytes: 0,
      totalSizeFreedMB: 0,
      totalSizeFreedGB: 0,
      executionTimeMs: 0,
      errors: [] as string[],
    };

    const userResults: Array<{
      userId: string;
      userEmail: string | null;
      filesDeleted: number;
      sizeFreedBytes: number;
      success: boolean;
      error?: string;
    }> = [];

    try {
      console.log(`Starting system-wide cleanup (dryRun: ${dryRun})`);

      // Get all users in batches
      let offset = 0;
      let hasMore = true;

      while (hasMore && Date.now() - startTime < maxExecutionTimeMs) {
        const users = await prisma.user.findMany({
          select: {
            id: true,
            email: true,
          },
          take: batchSize,
          skip: offset,
          orderBy: {
            createdAt: "asc",
          },
        });

        if (users.length === 0) {
          hasMore = false;
          break;
        }

        // Process each user
        for (const user of users) {
          try {
            const userResult =
              await FileManagementService.performComprehensiveCleanup(user.id, {
                dryRun,
                maxAgeMonths,
                maxSizeMB,
                includeOrphaned: true,
                includeUnusedProjects: true,
              });

            const userSummary = {
              userId: user.id,
              userEmail: user.email,
              filesDeleted: userResult.summary.filesDeleted,
              sizeFreedBytes: userResult.summary.totalSizeFreed,
              success: userResult.success,
              error: userResult.error,
            };

            userResults.push(userSummary);

            if (userResult.success) {
              summary.totalFilesDeleted += userResult.summary.filesDeleted;
              summary.totalSizeFreedBytes += userResult.summary.totalSizeFreed;
            } else if (userResult.error) {
              summary.errors.push(`User ${user.id}: ${userResult.error}`);
            }

            summary.usersProcessed++;

            // Log progress every 10 users
            if (summary.usersProcessed % 10 === 0) {
              console.log(
                `Processed ${summary.usersProcessed} users, deleted ${summary.totalFilesDeleted} files`
              );
            }

            // Check execution time limit
            if (Date.now() - startTime >= maxExecutionTimeMs) {
              console.log("Execution time limit reached, stopping cleanup");
              break;
            }
          } catch (error) {
            const errorMsg = `Error processing user ${user.id}: ${
              error instanceof Error ? error.message : "Unknown error"
            }`;
            summary.errors.push(errorMsg);
            console.error(errorMsg);

            userResults.push({
              userId: user.id,
              userEmail: user.email,
              filesDeleted: 0,
              sizeFreedBytes: 0,
              success: false,
              error: errorMsg,
            });

            summary.usersProcessed++;
          }
        }

        offset += batchSize;
        hasMore = users.length === batchSize;
      }

      // Calculate final statistics
      summary.executionTimeMs = Date.now() - startTime;
      summary.totalSizeFreedMB =
        Math.round((summary.totalSizeFreedBytes / (1024 * 1024)) * 100) / 100;
      summary.totalSizeFreedGB =
        Math.round((summary.totalSizeFreedBytes / (1024 * 1024 * 1024)) * 100) /
        100;

      console.log(`System-wide cleanup completed:`, {
        dryRun,
        usersProcessed: summary.usersProcessed,
        filesDeleted: summary.totalFilesDeleted,
        sizeFreedMB: summary.totalSizeFreedMB,
        executionTimeMs: summary.executionTimeMs,
        errors: summary.errors.length,
      });

      return {
        success: summary.errors.length === 0,
        summary,
        userResults,
      };
    } catch (error) {
      const errorMsg = `System-wide cleanup failed: ${
        error instanceof Error ? error.message : "Unknown error"
      }`;
      summary.errors.push(errorMsg);
      summary.executionTimeMs = Date.now() - startTime;

      console.error(errorMsg);

      return {
        success: false,
        summary,
        userResults,
      };
    }
  }

  /**
   * Clean up files for inactive users
   * Identifies and cleans up files for users who haven't been active recently
   */
  static async cleanupInactiveUsers(
    options: {
      dryRun?: boolean;
      inactiveMonths?: number;
      maxAgeMonths?: number;
      batchSize?: number;
    } = {}
  ): Promise<{
    success: boolean;
    summary: {
      inactiveUsersFound: number;
      inactiveUsersProcessed: number;
      totalFilesDeleted: number;
      totalSizeFreedBytes: number;
      totalSizeFreedMB: number;
      errors: string[];
    };
    inactiveUsers: Array<{
      userId: string;
      userEmail: string | null;
      lastActivity: Date | null;
      filesDeleted: number;
      sizeFreedBytes: number;
    }>;
  }> {
    const {
      dryRun = false,
      inactiveMonths = 6,
      maxAgeMonths = 3,
      batchSize = 20,
    } = options;

    const summary = {
      inactiveUsersFound: 0,
      inactiveUsersProcessed: 0,
      totalFilesDeleted: 0,
      totalSizeFreedBytes: 0,
      totalSizeFreedMB: 0,
      errors: [] as string[],
    };

    const inactiveUsers: Array<{
      userId: string;
      userEmail: string | null;
      lastActivity: Date | null;
      filesDeleted: number;
      sizeFreedBytes: number;
    }> = [];

    try {
      const cutoffDate = new Date();
      cutoffDate.setMonth(cutoffDate.getMonth() - inactiveMonths);

      console.log(`Finding users inactive since ${cutoffDate.toISOString()}`);

      // Find users who haven't been active recently
      const users = await prisma.user.findMany({
        where: {
          OR: [
            {
              // Users with no recent project activity
              projects: {
                none: {
                  OR: [
                    { updatedAt: { gte: cutoffDate } },
                    { messages: { some: { createdAt: { gte: cutoffDate } } } },
                    { widgets: { some: { updatedAt: { gte: cutoffDate } } } },
                  ],
                },
              },
            },
            {
              // Users with no projects at all
              projects: {
                none: {},
              },
            },
          ],
        },
        select: {
          id: true,
          email: true,
          updatedAt: true,
          projects: {
            select: {
              updatedAt: true,
              messages: {
                select: { createdAt: true },
                orderBy: { createdAt: "desc" },
                take: 1,
              },
              widgets: {
                select: { updatedAt: true },
                orderBy: { updatedAt: "desc" },
                take: 1,
              },
            },
            orderBy: { updatedAt: "desc" },
            take: 1,
          },
        },
        take: batchSize * 5, // Get more users to filter from
      });

      summary.inactiveUsersFound = users.length;

      console.log(`Found ${users.length} potentially inactive users`);

      // Process inactive users in batches
      for (let i = 0; i < users.length; i += batchSize) {
        const batch = users.slice(i, i + batchSize);

        await Promise.all(
          batch.map(async (user) => {
            try {
              // Determine last activity
              let lastActivity: Date | null = user.updatedAt;

              if (user.projects.length > 0) {
                const project = user.projects[0];
                const projectActivity = project.updatedAt;
                const messageActivity = project.messages[0]?.createdAt;
                const widgetActivity = project.widgets[0]?.updatedAt;

                const activities = [
                  projectActivity,
                  messageActivity,
                  widgetActivity,
                ].filter(Boolean);
                if (activities.length > 0) {
                  lastActivity = new Date(
                    Math.max(...activities.map((d) => d!.getTime()))
                  );
                }
              }

              // Skip if user has been active recently
              if (lastActivity && lastActivity >= cutoffDate) {
                return;
              }

              // Perform cleanup for this inactive user
              const cleanupResult =
                await FileManagementService.performComprehensiveCleanup(
                  user.id,
                  {
                    dryRun,
                    maxAgeMonths,
                    includeOrphaned: true,
                    includeUnusedProjects: true,
                  }
                );

              const userResult = {
                userId: user.id,
                userEmail: user.email,
                lastActivity,
                filesDeleted: cleanupResult.summary.filesDeleted,
                sizeFreedBytes: cleanupResult.summary.totalSizeFreed,
              };

              inactiveUsers.push(userResult);

              if (cleanupResult.success) {
                summary.totalFilesDeleted += cleanupResult.summary.filesDeleted;
                summary.totalSizeFreedBytes +=
                  cleanupResult.summary.totalSizeFreed;
              } else if (cleanupResult.error) {
                summary.errors.push(`User ${user.id}: ${cleanupResult.error}`);
              }

              summary.inactiveUsersProcessed++;

              console.log(
                `Processed inactive user ${user.id}: ${userResult.filesDeleted} files deleted`
              );
            } catch (error) {
              const errorMsg = `Error processing inactive user ${user.id}: ${
                error instanceof Error ? error.message : "Unknown error"
              }`;
              summary.errors.push(errorMsg);
              console.error(errorMsg);
            }
          })
        );
      }

      summary.totalSizeFreedMB =
        Math.round((summary.totalSizeFreedBytes / (1024 * 1024)) * 100) / 100;

      console.log(`Inactive user cleanup completed:`, {
        dryRun,
        inactiveUsersFound: summary.inactiveUsersFound,
        inactiveUsersProcessed: summary.inactiveUsersProcessed,
        filesDeleted: summary.totalFilesDeleted,
        sizeFreedMB: summary.totalSizeFreedMB,
        errors: summary.errors.length,
      });

      return {
        success: summary.errors.length === 0,
        summary,
        inactiveUsers,
      };
    } catch (error) {
      const errorMsg = `Inactive user cleanup failed: ${
        error instanceof Error ? error.message : "Unknown error"
      }`;
      summary.errors.push(errorMsg);
      console.error(errorMsg);

      return {
        success: false,
        summary,
        inactiveUsers,
      };
    }
  }

  /**
   * Generate system health report
   * Provides comprehensive insights into system file management health
   */
  static async generateSystemHealthReport(): Promise<{
    timestamp: Date;
    system: {
      totalUsers: number;
      totalProjects: number;
      totalFiles: number;
      totalSizeBytes: number;
      totalSizeMB: number;
      totalSizeGB: number;
    };
    health: {
      healthy: boolean;
      criticalIssues: number;
      highIssues: number;
      mediumIssues: number;
      lowIssues: number;
    };
    recommendations: {
      usersNeedingCleanup: number;
      inactiveUsers: number;
      potentialSavingsBytes: number;
      potentialSavingsMB: number;
      potentialSavingsGB: number;
      nextScheduledCleanup: Date;
    };
    topUsers: Array<{
      userId: string;
      userEmail: string | null;
      fileCount: number;
      totalSizeBytes: number;
      totalSizeMB: number;
      lastActivity: Date | null;
      needsCleanup: boolean;
    }>;
  }> {
    try {
      console.log("Generating system health report...");

      // Get system usage report
      const usageReport =
        await FileManagementService.UsageTracking.generateSystemUsageReport();

      // Get system health validation
      const healthCheck = await FileManagementService.validateSystemHealth();

      // Find inactive users (6+ months)
      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

      const inactiveUsersCount = await prisma.user.count({
        where: {
          projects: {
            none: {
              OR: [
                { updatedAt: { gte: sixMonthsAgo } },
                { messages: { some: { createdAt: { gte: sixMonthsAgo } } } },
                { widgets: { some: { updatedAt: { gte: sixMonthsAgo } } } },
              ],
            },
          },
        },
      });

      // Get top users with detailed activity information
      const topUsersWithActivity = await Promise.all(
        usageReport.topUsers.map(async (user) => {
          try {
            // Get user's last activity
            const userWithProjects = await prisma.user.findUnique({
              where: { id: user.userId },
              include: {
                projects: {
                  select: {
                    updatedAt: true,
                    messages: {
                      select: { createdAt: true },
                      orderBy: { createdAt: "desc" },
                      take: 1,
                    },
                    widgets: {
                      select: { updatedAt: true },
                      orderBy: { updatedAt: "desc" },
                      take: 1,
                    },
                  },
                  orderBy: { updatedAt: "desc" },
                  take: 1,
                },
              },
            });

            let lastActivity: Date | null = userWithProjects?.updatedAt || null;

            if (userWithProjects?.projects.length) {
              const project = userWithProjects.projects[0];
              const activities = [
                project.updatedAt,
                project.messages[0]?.createdAt,
                project.widgets[0]?.updatedAt,
              ].filter(Boolean);

              if (activities.length > 0) {
                lastActivity = new Date(
                  Math.max(...activities.map((d) => d!.getTime()))
                );
              }
            }

            const needsCleanup =
              user.totalSizeMB > 500 ||
              user.fileCount > 50 ||
              (lastActivity && lastActivity < sixMonthsAgo);

            return {
              userId: user.userId,
              userEmail: user.userEmail,
              fileCount: user.fileCount,
              totalSizeBytes: user.totalSizeBytes,
              totalSizeMB: user.totalSizeMB,
              lastActivity,
              needsCleanup,
            };
          } catch (error) {
            console.warn(
              `Could not get activity for user ${user.userId}:`,
              error
            );
            return {
              userId: user.userId,
              userEmail: user.userEmail,
              fileCount: user.fileCount,
              totalSizeBytes: user.totalSizeBytes,
              totalSizeMB: user.totalSizeMB,
              lastActivity: null,
              needsCleanup: user.totalSizeMB > 500 || user.fileCount > 50,
            };
          }
        })
      );

      // Calculate next scheduled cleanup (weekly)
      const nextScheduledCleanup = new Date();
      nextScheduledCleanup.setDate(nextScheduledCleanup.getDate() + 7);

      const report = {
        timestamp: new Date(),
        system: usageReport.system,
        health: {
          healthy: healthCheck.healthy,
          criticalIssues: healthCheck.summary.criticalIssues,
          highIssues: healthCheck.summary.highIssues,
          mediumIssues: healthCheck.summary.mediumIssues,
          lowIssues: healthCheck.summary.lowIssues,
        },
        recommendations: {
          usersNeedingCleanup: usageReport.recommendations.usersNeedingCleanup,
          inactiveUsers: inactiveUsersCount,
          potentialSavingsBytes:
            usageReport.recommendations.potentialSavingsBytes,
          potentialSavingsMB: usageReport.recommendations.potentialSavingsMB,
          potentialSavingsGB: usageReport.recommendations.potentialSavingsGB,
          nextScheduledCleanup,
        },
        topUsers: topUsersWithActivity,
      };

      console.log("System health report generated:", {
        totalUsers: report.system.totalUsers,
        totalFiles: report.system.totalFiles,
        totalSizeGB: report.system.totalSizeGB,
        healthy: report.health.healthy,
        criticalIssues: report.health.criticalIssues,
        usersNeedingCleanup: report.recommendations.usersNeedingCleanup,
        inactiveUsers: report.recommendations.inactiveUsers,
      });

      return report;
    } catch (error) {
      console.error("Error generating system health report:", error);
      throw new Error(
        `Failed to generate system health report: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  /**
   * Validate and repair file system integrity
   * Checks for and fixes common file system issues
   */
  static async validateAndRepairSystemIntegrity(
    options: {
      dryRun?: boolean;
      batchSize?: number;
      maxExecutionTimeMs?: number;
    } = {}
  ): Promise<{
    success: boolean;
    summary: {
      usersChecked: number;
      issuesFound: number;
      issuesRepaired: number;
      executionTimeMs: number;
      errors: string[];
    };
    issues: Array<{
      userId: string;
      userEmail: string | null;
      issueType:
        | "missing_in_storage"
        | "missing_in_database"
        | "metadata_mismatch";
      issueCount: number;
      repaired: boolean;
    }>;
  }> {
    const startTime = Date.now();
    const {
      dryRun = false,
      batchSize = 10,
      maxExecutionTimeMs = 60 * 60 * 1000, // 1 hour
    } = options;

    const summary = {
      usersChecked: 0,
      issuesFound: 0,
      issuesRepaired: 0,
      executionTimeMs: 0,
      errors: [] as string[],
    };

    const issues: Array<{
      userId: string;
      userEmail: string | null;
      issueType:
        | "missing_in_storage"
        | "missing_in_database"
        | "metadata_mismatch";
      issueCount: number;
      repaired: boolean;
    }> = [];

    try {
      console.log(`Starting system integrity validation (dryRun: ${dryRun})`);

      // Get all users in batches
      let offset = 0;
      let hasMore = true;

      while (hasMore && Date.now() - startTime < maxExecutionTimeMs) {
        const users = await prisma.user.findMany({
          select: {
            id: true,
            email: true,
          },
          take: batchSize,
          skip: offset,
          orderBy: {
            createdAt: "asc",
          },
        });

        if (users.length === 0) {
          hasMore = false;
          break;
        }

        // Check integrity for each user
        for (const user of users) {
          try {
            const integrityCheck =
              await FileManagementService.Cleanup.validateFileIntegrity(
                user.id
              );

            // Count issues by type
            const issuesByType = {
              missing_in_storage: integrityCheck.issues.filter(
                (i) => i.type === "missing_in_storage"
              ).length,
              missing_in_database: integrityCheck.issues.filter(
                (i) => i.type === "missing_in_database"
              ).length,
              metadata_mismatch: integrityCheck.issues.filter(
                (i) => i.type === "metadata_mismatch"
              ).length,
            };

            // Record issues
            Object.entries(issuesByType).forEach(([type, count]) => {
              if (count > 0 && isIntegrityIssueType(type)) {
                issues.push({
                  userId: user.id,
                  userEmail: user.email,
                  issueType: type,
                  issueCount: count,
                  repaired: false, // Would implement repair logic here
                });

                summary.issuesFound += count;
              }
            });

            summary.usersChecked++;

            // Log progress
            if (summary.usersChecked % 50 === 0) {
              console.log(
                `Checked ${summary.usersChecked} users, found ${summary.issuesFound} issues`
              );
            }

            // Check execution time limit
            if (Date.now() - startTime >= maxExecutionTimeMs) {
              console.log(
                "Execution time limit reached, stopping integrity check"
              );
              break;
            }
          } catch (error) {
            const errorMsg = `Error checking integrity for user ${user.id}: ${
              error instanceof Error ? error.message : "Unknown error"
            }`;
            summary.errors.push(errorMsg);
            console.error(errorMsg);
            summary.usersChecked++;
          }
        }

        offset += batchSize;
        hasMore = users.length === batchSize;
      }

      summary.executionTimeMs = Date.now() - startTime;

      console.log(`System integrity validation completed:`, {
        dryRun,
        usersChecked: summary.usersChecked,
        issuesFound: summary.issuesFound,
        executionTimeMs: summary.executionTimeMs,
        errors: summary.errors.length,
      });

      return {
        success: summary.errors.length === 0,
        summary,
        issues,
      };
    } catch (error) {
      const errorMsg = `System integrity validation failed: ${
        error instanceof Error ? error.message : "Unknown error"
      }`;
      summary.errors.push(errorMsg);
      summary.executionTimeMs = Date.now() - startTime;

      console.error(errorMsg);

      return {
        success: false,
        summary,
        issues,
      };
    }
  }
}
