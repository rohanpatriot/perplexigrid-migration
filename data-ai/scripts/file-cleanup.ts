#!/usr/bin/env tsx

/**
 * File Cleanup CLI Utility
 * Command-line interface for running file cleanup operations
 * Usage: npx tsx scripts/file-cleanup.ts [command] [options]
 */

import { ScheduledFileCleanupService } from "../lib/file-management/scheduled-cleanup";

interface CliOptions {
  dryRun?: boolean;
  maxAgeMonths?: number;
  maxSizeMB?: number;
  batchSize?: number;
  inactiveMonths?: number;
  help?: boolean;
}

function parseArgs(args: string[]): { command: string; options: CliOptions } {
  const command = args[0] || "help";
  const options: CliOptions = {};

  for (let i = 1; i < args.length; i++) {
    const arg = args[i];

    if (arg === "--dry-run") {
      options.dryRun = true;
    } else if (arg === "--max-age-months") {
      options.maxAgeMonths = parseInt(args[++i]);
    } else if (arg === "--max-size-mb") {
      options.maxSizeMB = parseInt(args[++i]);
    } else if (arg === "--batch-size") {
      options.batchSize = parseInt(args[++i]);
    } else if (arg === "--inactive-months") {
      options.inactiveMonths = parseInt(args[++i]);
    } else if (arg === "--help" || arg === "-h") {
      options.help = true;
    }
  }

  return { command, options };
}

function printHelp() {
  console.log(`
File Cleanup CLI Utility

Usage: npx tsx scripts/file-cleanup.ts [command] [options]

Commands:
  system-cleanup      Run system-wide cleanup for all users
  inactive-cleanup    Clean up files for inactive users
  health-report       Generate system health report
  integrity-check     Validate and repair file system integrity
  help               Show this help message

Options:
  --dry-run                    Preview changes without executing them
  --max-age-months <number>    Maximum age in months for files to keep (default: 12)
  --max-size-mb <number>       Maximum size in MB for files to keep (default: 100)
  --batch-size <number>        Number of users to process in each batch (default: 10)
  --inactive-months <number>   Months of inactivity to consider users inactive (default: 6)
  --help, -h                   Show this help message

Examples:
  npx tsx scripts/file-cleanup.ts system-cleanup --dry-run
  npx tsx scripts/file-cleanup.ts inactive-cleanup --inactive-months 12
  npx tsx scripts/file-cleanup.ts health-report
  npx tsx scripts/file-cleanup.ts integrity-check --batch-size 20
`);
}

async function runSystemCleanup(options: CliOptions) {
  console.log("🧹 Starting system-wide cleanup...");
  console.log("Options:", {
    dryRun: options.dryRun || false,
    maxAgeMonths: options.maxAgeMonths || 12,
    maxSizeMB: options.maxSizeMB || 100,
    batchSize: options.batchSize || 10,
  });

  const startTime = Date.now();

  try {
    const result = await ScheduledFileCleanupService.runSystemWideCleanup({
      dryRun: options.dryRun,
      maxAgeMonths: options.maxAgeMonths,
      maxSizeMB: options.maxSizeMB,
      batchSize: options.batchSize,
    });

    const duration = Date.now() - startTime;

    console.log("\n✅ System cleanup completed!");
    console.log("Summary:", {
      success: result.success,
      usersProcessed: result.summary.usersProcessed,
      filesDeleted: result.summary.totalFilesDeleted,
      sizeFreedMB: result.summary.totalSizeFreedMB,
      sizeFreedGB: result.summary.totalSizeFreedGB,
      executionTimeMs: result.summary.executionTimeMs,
      totalDurationMs: duration,
      errors: result.summary.errors.length,
    });

    if (result.summary.errors.length > 0) {
      console.log("\n⚠️  Errors encountered:");
      result.summary.errors.forEach((error, index) => {
        console.log(`  ${index + 1}. ${error}`);
      });
    }

    // Show top users with most cleanup
    const topCleanupUsers = result.userResults
      .filter((u) => u.success && u.filesDeleted > 0)
      .sort((a, b) => b.sizeFreedBytes - a.sizeFreedBytes)
      .slice(0, 5);

    if (topCleanupUsers.length > 0) {
      console.log("\n📊 Top users with most cleanup:");
      topCleanupUsers.forEach((user, index) => {
        console.log(
          `  ${index + 1}. ${user.userEmail || user.userId}: ${
            user.filesDeleted
          } files, ${
            Math.round((user.sizeFreedBytes / (1024 * 1024)) * 100) / 100
          }MB`
        );
      });
    }

    process.exit(result.success ? 0 : 1);
  } catch (error) {
    console.error("❌ System cleanup failed:", error);
    process.exit(1);
  }
}

async function runInactiveCleanup(options: CliOptions) {
  console.log("🧹 Starting inactive user cleanup...");
  console.log("Options:", {
    dryRun: options.dryRun || false,
    inactiveMonths: options.inactiveMonths || 6,
    maxAgeMonths: options.maxAgeMonths || 3,
    batchSize: options.batchSize || 20,
  });

  const startTime = Date.now();

  try {
    const result = await ScheduledFileCleanupService.cleanupInactiveUsers({
      dryRun: options.dryRun,
      inactiveMonths: options.inactiveMonths,
      maxAgeMonths: options.maxAgeMonths,
      batchSize: options.batchSize,
    });

    const duration = Date.now() - startTime;

    console.log("\n✅ Inactive user cleanup completed!");
    console.log("Summary:", {
      success: result.success,
      inactiveUsersFound: result.summary.inactiveUsersFound,
      inactiveUsersProcessed: result.summary.inactiveUsersProcessed,
      filesDeleted: result.summary.totalFilesDeleted,
      sizeFreedMB: result.summary.totalSizeFreedMB,
      totalDurationMs: duration,
      errors: result.summary.errors.length,
    });

    if (result.summary.errors.length > 0) {
      console.log("\n⚠️  Errors encountered:");
      result.summary.errors.forEach((error, index) => {
        console.log(`  ${index + 1}. ${error}`);
      });
    }

    // Show inactive users with cleanup
    const usersWithCleanup = result.inactiveUsers
      .filter((u) => u.filesDeleted > 0)
      .sort((a, b) => b.sizeFreedBytes - a.sizeFreedBytes)
      .slice(0, 10);

    if (usersWithCleanup.length > 0) {
      console.log("\n📊 Inactive users with cleanup:");
      usersWithCleanup.forEach((user, index) => {
        const daysSinceActivity = user.lastActivity
          ? Math.floor(
              (Date.now() - user.lastActivity.getTime()) / (1000 * 60 * 60 * 24)
            )
          : "Never";
        console.log(
          `  ${index + 1}. ${user.userEmail || user.userId}: ${
            user.filesDeleted
          } files, ${
            Math.round((user.sizeFreedBytes / (1024 * 1024)) * 100) / 100
          }MB (inactive: ${daysSinceActivity} days)`
        );
      });
    }

    process.exit(result.success ? 0 : 1);
  } catch (error) {
    console.error("❌ Inactive user cleanup failed:", error);
    process.exit(1);
  }
}

async function runHealthReport() {
  console.log("📊 Generating system health report...");

  const startTime = Date.now();

  try {
    const report =
      await ScheduledFileCleanupService.generateSystemHealthReport();
    const duration = Date.now() - startTime;

    console.log("\n✅ System health report generated!");
    console.log("System Overview:", {
      totalUsers: report.system.totalUsers,
      totalProjects: report.system.totalProjects,
      totalFiles: report.system.totalFiles,
      totalSizeGB: report.system.totalSizeGB,
      generationTimeMs: duration,
    });

    console.log("\nHealth Status:", {
      healthy: report.health.healthy ? "✅ Healthy" : "⚠️  Issues Found",
      criticalIssues: report.health.criticalIssues,
      highIssues: report.health.highIssues,
      mediumIssues: report.health.mediumIssues,
      lowIssues: report.health.lowIssues,
    });

    console.log("\nRecommendations:", {
      usersNeedingCleanup: report.recommendations.usersNeedingCleanup,
      inactiveUsers: report.recommendations.inactiveUsers,
      potentialSavingsGB: report.recommendations.potentialSavingsGB,
      nextScheduledCleanup: report.recommendations.nextScheduledCleanup
        .toISOString()
        .split("T")[0],
    });

    // Show top users
    console.log("\n📊 Top users by storage usage:");
    report.topUsers.slice(0, 10).forEach((user, index) => {
      const needsCleanup = user.needsCleanup ? "⚠️" : "✅";
      const lastActivity = user.lastActivity
        ? user.lastActivity.toISOString().split("T")[0]
        : "Never";
      console.log(
        `  ${index + 1}. ${needsCleanup} ${user.userEmail || user.userId}: ${
          user.fileCount
        } files, ${user.totalSizeMB}MB (last active: ${lastActivity})`
      );
    });

    process.exit(0);
  } catch (error) {
    console.error("❌ Health report generation failed:", error);
    process.exit(1);
  }
}

async function runIntegrityCheck(options: CliOptions) {
  console.log("🔍 Starting file system integrity check...");
  console.log("Options:", {
    dryRun: options.dryRun || false,
    batchSize: options.batchSize || 10,
  });

  const startTime = Date.now();

  try {
    const result =
      await ScheduledFileCleanupService.validateAndRepairSystemIntegrity({
        dryRun: options.dryRun,
        batchSize: options.batchSize,
      });

    const duration = Date.now() - startTime;

    console.log("\n✅ Integrity check completed!");
    console.log("Summary:", {
      success: result.success,
      usersChecked: result.summary.usersChecked,
      issuesFound: result.summary.issuesFound,
      issuesRepaired: result.summary.issuesRepaired,
      executionTimeMs: result.summary.executionTimeMs,
      totalDurationMs: duration,
      errors: result.summary.errors.length,
    });

    if (result.summary.errors.length > 0) {
      console.log("\n⚠️  Errors encountered:");
      result.summary.errors.forEach((error, index) => {
        console.log(`  ${index + 1}. ${error}`);
      });
    }

    // Show issues by type
    const issuesByType = result.issues.reduce((acc, issue) => {
      acc[issue.issueType] = (acc[issue.issueType] || 0) + issue.issueCount;
      return acc;
    }, {} as Record<string, number>);

    if (Object.keys(issuesByType).length > 0) {
      console.log("\n📊 Issues found by type:");
      Object.entries(issuesByType).forEach(([type, count]) => {
        console.log(`  ${type}: ${count} issues`);
      });
    }

    // Show users with most issues
    const usersWithIssues = result.issues
      .reduce((acc, issue) => {
        const existing = acc.find((u) => u.userId === issue.userId);
        if (existing) {
          existing.totalIssues += issue.issueCount;
        } else {
          acc.push({
            userId: issue.userId,
            userEmail: issue.userEmail,
            totalIssues: issue.issueCount,
          });
        }
        return acc;
      }, [] as Array<{ userId: string; userEmail: string | null; totalIssues: number }>)
      .sort((a, b) => b.totalIssues - a.totalIssues)
      .slice(0, 10);

    if (usersWithIssues.length > 0) {
      console.log("\n📊 Users with most issues:");
      usersWithIssues.forEach((user, index) => {
        console.log(
          `  ${index + 1}. ${user.userEmail || user.userId}: ${
            user.totalIssues
          } issues`
        );
      });
    }

    process.exit(result.success ? 0 : 1);
  } catch (error) {
    console.error("❌ Integrity check failed:", error);
    process.exit(1);
  }
}

async function main() {
  const args = process.argv.slice(2);
  const { command, options } = parseArgs(args);

  if (options.help || command === "help") {
    printHelp();
    process.exit(0);
  }

  // Validate numeric options
  if (
    options.maxAgeMonths !== undefined &&
    (options.maxAgeMonths < 1 || options.maxAgeMonths > 60)
  ) {
    console.error("❌ --max-age-months must be between 1 and 60");
    process.exit(1);
  }

  if (
    options.maxSizeMB !== undefined &&
    (options.maxSizeMB < 1 || options.maxSizeMB > 10000)
  ) {
    console.error("❌ --max-size-mb must be between 1 and 10000");
    process.exit(1);
  }

  if (
    options.batchSize !== undefined &&
    (options.batchSize < 1 || options.batchSize > 100)
  ) {
    console.error("❌ --batch-size must be between 1 and 100");
    process.exit(1);
  }

  if (
    options.inactiveMonths !== undefined &&
    (options.inactiveMonths < 1 || options.inactiveMonths > 60)
  ) {
    console.error("❌ --inactive-months must be between 1 and 60");
    process.exit(1);
  }

  console.log(`🚀 Starting file cleanup utility - ${command}`);
  console.log(`⏰ Started at: ${new Date().toISOString()}`);

  switch (command) {
    case "system-cleanup":
      await runSystemCleanup(options);
      break;
    case "inactive-cleanup":
      await runInactiveCleanup(options);
      break;
    case "health-report":
      await runHealthReport();
      break;
    case "integrity-check":
      await runIntegrityCheck(options);
      break;
    default:
      console.error(`❌ Unknown command: ${command}`);
      printHelp();
      process.exit(1);
  }
}

// Handle uncaught errors
process.on("uncaughtException", (error) => {
  console.error("❌ Uncaught exception:", error);
  process.exit(1);
});

process.on("unhandledRejection", (reason, promise) => {
  console.error("❌ Unhandled rejection at:", promise, "reason:", reason);
  process.exit(1);
});

// Run the CLI
main().catch((error) => {
  console.error("❌ CLI execution failed:", error);
  process.exit(1);
});
