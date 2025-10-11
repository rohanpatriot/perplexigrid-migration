import { exec } from "child_process";
import { promisify } from "util";
import { writeFile, readFile, mkdir } from "fs/promises";
import { join } from "path";
import { existsSync } from "fs";

const execAsync = promisify(exec);

/**
 * Database backup and recovery utilities
 */
export class DatabaseBackup {
  private static backupDir = process.env.BACKUP_DIR || "./backups";
  private static databaseUrl =
    process.env.DATABASE_URL || process.env.DIRECT_DATABASE_URL;

  /**
   * Create a database backup
   */
  static async createBackup(name?: string): Promise<{
    success: boolean;
    backupPath?: string;
    error?: string;
    size?: number;
  }> {
    try {
      // Ensure backup directory exists
      if (!existsSync(this.backupDir)) {
        await mkdir(this.backupDir, { recursive: true });
      }

      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      const backupName = name || `backup-${timestamp}`;
      const backupPath = join(this.backupDir, `${backupName}.sql`);

      if (!this.databaseUrl) {
        throw new Error("DATABASE_URL not configured");
      }

      // Extract database connection details
      const url = new URL(this.databaseUrl);
      const dbName = url.pathname.slice(1);
      const host = url.hostname;
      const port = url.port || "5432";
      const username = url.username;
      const password = url.password;

      // Create pg_dump command
      const command = `PGPASSWORD="${password}" pg_dump -h ${host} -p ${port} -U ${username} -d ${dbName} --no-owner --no-privileges --clean --if-exists > "${backupPath}"`;

      await execAsync(command);

      // Get backup file size
      const stats = await import("fs").then((fs) =>
        fs.promises.stat(backupPath)
      );
      const size = stats.size;

      // Create backup metadata
      const metadata = {
        name: backupName,
        timestamp: new Date().toISOString(),
        size,
        databaseUrl: this.databaseUrl.replace(/:[^:@]*@/, ":***@"), // Hide password
      };

      await writeFile(
        join(this.backupDir, `${backupName}.meta.json`),
        JSON.stringify(metadata, null, 2)
      );

      console.log(
        `Database backup created: ${backupPath} (${(size / 1024 / 1024).toFixed(
          2
        )} MB)`
      );

      return {
        success: true,
        backupPath,
        size,
      };
    } catch (error) {
      console.error("Backup failed:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Restore database from backup
   */
  static async restoreBackup(backupPath: string): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      if (!existsSync(backupPath)) {
        throw new Error(`Backup file not found: ${backupPath}`);
      }

      if (!this.databaseUrl) {
        throw new Error("DATABASE_URL not configured");
      }

      // Extract database connection details
      const url = new URL(this.databaseUrl);
      const dbName = url.pathname.slice(1);
      const host = url.hostname;
      const port = url.port || "5432";
      const username = url.username;
      const password = url.password;

      // Create psql command to restore
      const command = `PGPASSWORD="${password}" psql -h ${host} -p ${port} -U ${username} -d ${dbName} < "${backupPath}"`;

      await execAsync(command);

      console.log(`Database restored from: ${backupPath}`);

      return { success: true };
    } catch (error) {
      console.error("Restore failed:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * List available backups
   */
  static async listBackups(): Promise<
    Array<{
      name: string;
      path: string;
      timestamp: string;
      size: number;
      sizeFormatted: string;
    }>
  > {
    try {
      if (!existsSync(this.backupDir)) {
        return [];
      }

      const { readdir } = await import("fs/promises");
      const files = await readdir(this.backupDir);

      const backups = [];

      for (const file of files) {
        if (file.endsWith(".sql")) {
          const backupPath = join(this.backupDir, file);
          const metaPath = join(
            this.backupDir,
            file.replace(".sql", ".meta.json")
          );

          let metadata = null;
          if (existsSync(metaPath)) {
            try {
              const metaContent = await readFile(metaPath, "utf-8");
              metadata = JSON.parse(metaContent);
            } catch (error) {
              console.warn(`Failed to read metadata for ${file}:`, error);
            }
          }

          // Get file stats if metadata is not available
          if (!metadata) {
            const stats = await import("fs").then((fs) =>
              fs.promises.stat(backupPath)
            );
            metadata = {
              name: file.replace(".sql", ""),
              timestamp: stats.mtime.toISOString(),
              size: stats.size,
            };
          }

          backups.push({
            name: metadata.name,
            path: backupPath,
            timestamp: metadata.timestamp,
            size: metadata.size,
            sizeFormatted: `${(metadata.size / 1024 / 1024).toFixed(2)} MB`,
          });
        }
      }

      // Sort by timestamp descending (newest first)
      backups.sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );

      return backups;
    } catch (error) {
      console.error("Failed to list backups:", error);
      return [];
    }
  }

  /**
   * Delete old backups (keep only the specified number)
   */
  static async cleanupOldBackups(keepCount: number = 10): Promise<{
    success: boolean;
    deletedCount: number;
    error?: string;
  }> {
    try {
      const backups = await this.listBackups();

      if (backups.length <= keepCount) {
        return { success: true, deletedCount: 0 };
      }

      const backupsToDelete = backups.slice(keepCount);
      let deletedCount = 0;

      for (const backup of backupsToDelete) {
        try {
          const { unlink } = await import("fs/promises");
          await unlink(backup.path);

          // Also delete metadata file if it exists
          const metaPath = backup.path.replace(".sql", ".meta.json");
          if (existsSync(metaPath)) {
            await unlink(metaPath);
          }

          deletedCount++;
          console.log(`Deleted old backup: ${backup.name}`);
        } catch (error) {
          console.warn(`Failed to delete backup ${backup.name}:`, error);
        }
      }

      return { success: true, deletedCount };
    } catch (error) {
      console.error("Cleanup failed:", error);
      return {
        success: false,
        deletedCount: 0,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Schedule automatic backups
   */
  static scheduleBackups(intervalHours: number = 24): NodeJS.Timeout {
    const intervalMs = intervalHours * 60 * 60 * 1000;

    console.log(`Scheduling automatic backups every ${intervalHours} hours`);

    return setInterval(async () => {
      console.log("Running scheduled backup...");
      const result = await this.createBackup();

      if (result.success) {
        console.log("Scheduled backup completed successfully");

        // Cleanup old backups
        await this.cleanupOldBackups();
      } else {
        console.error("Scheduled backup failed:", result.error);
      }
    }, intervalMs);
  }

  /**
   * Verify backup integrity
   */
  static async verifyBackup(backupPath: string): Promise<{
    valid: boolean;
    error?: string;
    checks: {
      fileExists: boolean;
      fileSize: number;
      hasContent: boolean;
      hasTables: boolean;
    };
  }> {
    try {
      const checks = {
        fileExists: false,
        fileSize: 0,
        hasContent: false,
        hasTables: false,
      };

      // Check if file exists
      checks.fileExists = existsSync(backupPath);
      if (!checks.fileExists) {
        return {
          valid: false,
          error: "Backup file does not exist",
          checks,
        };
      }

      // Check file size
      const stats = await import("fs").then((fs) =>
        fs.promises.stat(backupPath)
      );
      checks.fileSize = stats.size;
      checks.hasContent = stats.size > 0;

      if (!checks.hasContent) {
        return {
          valid: false,
          error: "Backup file is empty",
          checks,
        };
      }

      // Check if backup contains table definitions
      const content = await readFile(backupPath, "utf-8");
      checks.hasTables =
        content.includes("CREATE TABLE") || content.includes("CREATE SCHEMA");

      const valid = checks.fileExists && checks.hasContent && checks.hasTables;

      return {
        valid,
        error: valid
          ? undefined
          : "Backup file appears to be invalid or incomplete",
        checks,
      };
    } catch (error) {
      return {
        valid: false,
        error: error instanceof Error ? error.message : "Unknown error",
        checks: {
          fileExists: false,
          fileSize: 0,
          hasContent: false,
          hasTables: false,
        },
      };
    }
  }

  /**
   * Get backup statistics
   */
  static async getBackupStats(): Promise<{
    totalBackups: number;
    totalSize: number;
    totalSizeFormatted: string;
    oldestBackup?: string;
    newestBackup?: string;
  }> {
    const backups = await this.listBackups();

    const totalSize = backups.reduce((sum, backup) => sum + backup.size, 0);

    return {
      totalBackups: backups.length,
      totalSize,
      totalSizeFormatted: `${(totalSize / 1024 / 1024).toFixed(2)} MB`,
      oldestBackup:
        backups.length > 0 ? backups[backups.length - 1].timestamp : undefined,
      newestBackup: backups.length > 0 ? backups[0].timestamp : undefined,
    };
  }
}

/**
 * Backup management for production environments
 */
export class ProductionBackupManager {
  private static backupInterval: NodeJS.Timeout | null = null;

  /**
   * Initialize production backup system
   */
  static initialize(
    config: {
      intervalHours?: number;
      keepCount?: number;
      autoCleanup?: boolean;
    } = {}
  ) {
    const {
      intervalHours = 6, // Every 6 hours
      keepCount = 48, // Keep 48 backups (2 weeks at 6-hour intervals)
      autoCleanup = true,
    } = config;

    // Schedule regular backups
    this.backupInterval = DatabaseBackup.scheduleBackups(intervalHours);

    // Schedule cleanup if enabled
    if (autoCleanup) {
      setInterval(async () => {
        await DatabaseBackup.cleanupOldBackups(keepCount);
      }, 24 * 60 * 60 * 1000); // Daily cleanup
    }

    console.log("Production backup system initialized");
  }

  /**
   * Stop backup system
   */
  static stop() {
    if (this.backupInterval) {
      clearInterval(this.backupInterval);
      this.backupInterval = null;
      console.log("Production backup system stopped");
    }
  }

  /**
   * Create emergency backup
   */
  static async createEmergencyBackup(): Promise<{
    success: boolean;
    backupPath?: string;
    error?: string;
  }> {
    console.log("Creating emergency backup...");
    return DatabaseBackup.createBackup(`emergency-${Date.now()}`);
  }
}
