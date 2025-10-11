import { Storage } from "@google-cloud/storage";

/**
 * Google Cloud Storage service for file upload and management
 * Follows the original PerplexiGrid patterns but uses Google Cloud Storage instead of Supabase Storage
 */
export class CloudStorageService {
  private static storage = new Storage({
    projectId: process.env.GOOGLE_CLOUD_PROJECT_ID,
    keyFilename: process.env.GOOGLE_CLOUD_KEY_FILE,
    // Alternative: Use base64 encoded credentials
    ...(process.env.GOOGLE_CLOUD_CREDENTIALS_BASE64 && {
      credentials: JSON.parse(
        Buffer.from(
          process.env.GOOGLE_CLOUD_CREDENTIALS_BASE64,
          "base64"
        ).toString()
      ),
    }),
  });

  private static bucket = this.storage.bucket(
    process.env.GOOGLE_CLOUD_STORAGE_BUCKET!
  );

  /**
   * Upload a file to Google Cloud Storage
   * @param file - The file to upload
   * @param userId - The user ID for organizing files
   * @param projectId - The project ID for organizing files
   * @returns The file path in Google Cloud Storage
   */
  static async uploadFile(
    file: File,
    userId: string,
    projectId: string,
    destinationPath?: string
  ): Promise<string> {
    try {
      const sanitizedFileName = this.sanitizeFilename(file.name);
      const filename =
        destinationPath ??
        `${userId}/${projectId}/${sanitizedFileName}`;

      const fileBuffer = Buffer.from(await file.arrayBuffer());
      const cloudFile = this.bucket.file(filename);

      await cloudFile.save(fileBuffer, {
        metadata: {
          contentType: file.type,
          metadata: {
            originalName: file.name,
            sanitizedName: sanitizedFileName,
            uploadedBy: userId,
            projectId,
            uploadedAt: new Date().toISOString(),
          },
        },
        resumable: false, // Use simple upload for smaller files
      });

      return filename;
    } catch (error) {
      console.error("Error uploading file to Google Cloud Storage:", error);
      throw new Error(
        `Failed to upload file: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  /**
   * Delete a file from Google Cloud Storage
   * @param filename - The file path to delete
   */
  static async deleteFile(filename: string): Promise<void> {
    try {
      await this.bucket.file(filename).delete();
    } catch (error) {
      console.error("Error deleting file from Google Cloud Storage:", error);
      throw new Error(
        `Failed to delete file: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  /**
   * Get a public URL for a file
   * @param filename - The file path
   * @returns The public URL
   */
  static getPublicUrl(filename: string): string {
    return `https://storage.googleapis.com/${process.env.GOOGLE_CLOUD_STORAGE_BUCKET}/${filename}`;
  }

  /**
   * Get a signed URL for temporary access to a file
   * @param filename - The file path
   * @param expiresInMinutes - How long the URL should be valid (default: 60 minutes)
   * @returns The signed URL
   */
  static async getSignedUrl(
    filename: string,
    expiresInMinutes: number = 60
  ): Promise<string> {
    try {
      const [url] = await this.bucket.file(filename).getSignedUrl({
        action: "read",
        expires: Date.now() + expiresInMinutes * 60 * 1000,
      });
      return url;
    } catch (error) {
      console.error("Error generating signed URL:", error);
      throw new Error(
        `Failed to generate signed URL: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  /**
   * Check if a file exists in Google Cloud Storage
   * @param filename - The file path to check
   * @returns Whether the file exists
   */
  static async fileExists(filename: string): Promise<boolean> {
    try {
      const [exists] = await this.bucket.file(filename).exists();
      return exists;
    } catch (error) {
      console.error("Error checking file existence:", error);
      return false;
    }
  }

  /**
   * Get file metadata
   * @param filename - The file path
   * @returns File metadata
   */
  static async getFileMetadata(filename: string) {
    try {
      const [metadata] = await this.bucket.file(filename).getMetadata();
      return {
        name: metadata.name,
        size: parseInt(metadata.size || "0"),
        contentType: metadata.contentType,
        created: metadata.timeCreated,
        updated: metadata.updated,
        originalName: metadata.metadata?.originalName,
        uploadedBy: metadata.metadata?.uploadedBy,
        projectId: metadata.metadata?.projectId,
      };
    } catch (error) {
      console.error("Error getting file metadata:", error);
      throw new Error(
        `Failed to get file metadata: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  /**
   * List files in a directory (by prefix)
   * @param prefix - The directory prefix (e.g., "userId/projectId/")
   * @returns Array of file names
   */
  static async listFiles(prefix: string): Promise<string[]> {
    try {
      const [files] = await this.bucket.getFiles({ prefix });
      return files.map((file) => file.name);
    } catch (error) {
      console.error("Error listing files:", error);
      throw new Error(
        `Failed to list files: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  /**
   * Validate file before upload with comprehensive security checks
   * @param file - The file to validate
   * @param maxSizeBytes - Maximum file size in bytes (default: 50MB)
   * @param allowedTypes - Array of allowed MIME types (default: common file types)
   * @returns Validation result
   */
  static validateFile(
    file: File,
    maxSizeBytes: number = 50 * 1024 * 1024, // 50MB
    allowedTypes: string[] = [
      "text/plain",
      "text/csv",
      "application/json",
      "application/pdf",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "image/jpeg",
      "image/png",
      "image/gif",
      "image/webp",
    ]
  ): { valid: boolean; error?: string } {
    // Check if file exists
    if (!file) {
      return {
        valid: false,
        error: "No file provided",
      };
    }

    // Check file size (minimum and maximum)
    if (file.size === 0) {
      return {
        valid: false,
        error: "File is empty",
      };
    }

    if (file.size > maxSizeBytes) {
      return {
        valid: false,
        error: `File size exceeds maximum allowed size of ${Math.round(
          maxSizeBytes / (1024 * 1024)
        )}MB`,
      };
    }

    // Check file name
    if (!file.name || file.name.length === 0) {
      return {
        valid: false,
        error: "File name is required",
      };
    }

    if (file.name.length > 255) {
      return {
        valid: false,
        error: "File name must be less than 255 characters",
      };
    }

    // Check for dangerous file name patterns
    const dangerousPatterns = [
      /\.\./, // Path traversal
      /[<>:"|?*]/, // Invalid filename characters
      /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/i, // Windows reserved names
      /^\./, // Hidden files starting with dot
      /\.$/, // Files ending with dot
    ];

    for (const pattern of dangerousPatterns) {
      if (pattern.test(file.name)) {
        return {
          valid: false,
          error: "File name contains invalid characters or patterns",
        };
      }
    }

    // Check file extension against MIME type for basic consistency
    const fileExtension = file.name.toLowerCase().split(".").pop();
    const mimeTypeExtensionMap: Record<string, string[]> = {
      "text/plain": ["txt"],
      "text/csv": ["csv"],
      "application/json": ["json"],
      "application/pdf": ["pdf"],
      "application/vnd.ms-excel": ["xls"],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [
        "xlsx",
      ],
      "image/jpeg": ["jpg", "jpeg"],
      "image/png": ["png"],
      "image/gif": ["gif"],
      "image/webp": ["webp"],
    };

    // Check MIME type
    if (!allowedTypes.includes(file.type)) {
      return {
        valid: false,
        error: `File type ${
          file.type || "unknown"
        } is not allowed. Allowed types: ${allowedTypes.join(", ")}`,
      };
    }

    // Validate extension matches MIME type (basic check)
    if (fileExtension && file.type) {
      const expectedExtensions = mimeTypeExtensionMap[file.type];
      if (expectedExtensions && !expectedExtensions.includes(fileExtension)) {
        return {
          valid: false,
          error: `File extension .${fileExtension} does not match MIME type ${file.type}`,
        };
      }
    }

    // Check for executable file extensions (security)
    const executableExtensions = [
      "exe",
      "bat",
      "cmd",
      "com",
      "pif",
      "scr",
      "vbs",
      "js",
      "jar",
      "app",
      "deb",
      "pkg",
      "rpm",
      "dmg",
      "iso",
      "msi",
      "run",
      "sh",
      "php",
      "asp",
      "aspx",
      "jsp",
      "py",
      "rb",
      "pl",
      "cgi",
    ];

    if (fileExtension && executableExtensions.includes(fileExtension)) {
      return {
        valid: false,
        error: `Executable file type .${fileExtension} is not allowed for security reasons`,
      };
    }

    return { valid: true };
  }

  /**
   * Advanced file content validation (basic magic number checking)
   * @param file - The file to validate
   * @returns Validation result with content analysis
   */
  static async validateFileContent(file: File): Promise<{
    valid: boolean;
    error?: string;
    detectedType?: string;
  }> {
    try {
      // Read first few bytes to check magic numbers
      const buffer = await file.slice(0, 16).arrayBuffer();
      const bytes = new Uint8Array(buffer);

      // Common file magic numbers for validation
      const magicNumbers: Record<string, { bytes: number[]; type: string }> = {
        pdf: { bytes: [0x25, 0x50, 0x44, 0x46], type: "application/pdf" },
        png: { bytes: [0x89, 0x50, 0x4e, 0x47], type: "image/png" },
        jpeg: { bytes: [0xff, 0xd8, 0xff], type: "image/jpeg" },
        gif87: {
          bytes: [0x47, 0x49, 0x46, 0x38, 0x37, 0x61],
          type: "image/gif",
        },
        gif89: {
          bytes: [0x47, 0x49, 0x46, 0x38, 0x39, 0x61],
          type: "image/gif",
        },
        webp: { bytes: [0x52, 0x49, 0x46, 0x46], type: "image/webp" }, // RIFF header
      };

      // Check for known magic numbers
      let detectedType: string | undefined;
      for (const [name, magic] of Object.entries(magicNumbers)) {
        if (magic.bytes.every((byte, index) => bytes[index] === byte)) {
          detectedType = magic.type;
          break;
        }
      }

      // For WebP, need additional check for WEBP signature
      if (detectedType === "image/webp") {
        const webpSignature = new Uint8Array(
          await file.slice(8, 12).arrayBuffer()
        );
        if (
          !(
            webpSignature[0] === 0x57 &&
            webpSignature[1] === 0x45 &&
            webpSignature[2] === 0x42 &&
            webpSignature[3] === 0x50
          )
        ) {
          detectedType = undefined;
        }
      }

      // If we detected a type, verify it matches the declared MIME type
      if (detectedType && file.type && detectedType !== file.type) {
        return {
          valid: false,
          error: `File content type ${detectedType} does not match declared type ${file.type}`,
          detectedType,
        };
      }

      // Check for suspicious content patterns
      const textContent = await file
        .slice(0, 1024)
        .text()
        .catch(() => "");
      const suspiciousPatterns = [
        /<script[^>]*>/i,
        /javascript:/i,
        /vbscript:/i,
        /on\w+\s*=/i,
        /<iframe[^>]*>/i,
        /<object[^>]*>/i,
        /<embed[^>]*>/i,
      ];

      for (const pattern of suspiciousPatterns) {
        if (pattern.test(textContent)) {
          return {
            valid: false,
            error: "File contains potentially malicious content",
            detectedType,
          };
        }
      }

      return {
        valid: true,
        detectedType: detectedType || file.type,
      };
    } catch (error) {
      console.error("Error validating file content:", error);
      return {
        valid: false,
        error: "Failed to validate file content",
      };
    }
  }

  /**
   * Initialize bucket with proper CORS configuration
   * This should be called during application setup
   */
  static async initializeBucket(): Promise<void> {
    try {
      const [exists] = await this.bucket.exists();
      if (!exists) {
        console.warn(
          `Bucket ${process.env.GOOGLE_CLOUD_STORAGE_BUCKET} does not exist`
        );
        return;
      }

      // Set CORS configuration for web uploads
      await this.bucket.setCorsConfiguration([
        {
          origin: [process.env.NEXTAUTH_URL || "http://localhost:3000"],
          method: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
          responseHeader: ["Content-Type", "Authorization"],
          maxAgeSeconds: 3600,
        },
      ]);

      console.log("Google Cloud Storage bucket initialized successfully");
    } catch (error) {
      console.error("Error initializing Google Cloud Storage bucket:", error);
      throw new Error(
        `Failed to initialize bucket: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  /**
   * Delete multiple files by prefix (for cleanup operations)
   * @param prefix - The prefix to match files (e.g., "userId/projectId/")
   * @returns Number of files deleted
   */
  static async deleteFilesByPrefix(prefix: string): Promise<number> {
    try {
      const [files] = await this.bucket.getFiles({ prefix });

      if (files.length === 0) {
        return 0;
      }

      // Delete files in batches to avoid overwhelming the API
      const batchSize = 100;
      let deletedCount = 0;

      for (let i = 0; i < files.length; i += batchSize) {
        const batch = files.slice(i, i + batchSize);
        await Promise.all(batch.map((file) => file.delete()));
        deletedCount += batch.length;
      }

      return deletedCount;
    } catch (error) {
      console.error("Error deleting files by prefix:", error);
      throw new Error(
        `Failed to delete files: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  /**
   * Get storage usage statistics for a user or project
   * @param prefix - The prefix to calculate usage for (e.g., "userId/" or "userId/projectId/")
   * @returns Storage usage information
   */
  static async getStorageUsage(prefix: string): Promise<{
    fileCount: number;
    totalSizeBytes: number;
    totalSizeMB: number;
  }> {
    try {
      const [files] = await this.bucket.getFiles({ prefix });

      let totalSizeBytes = 0;
      for (const file of files) {
        const [metadata] = await file.getMetadata();
        totalSizeBytes += parseInt(metadata.size || "0");
      }

      return {
        fileCount: files.length,
        totalSizeBytes,
        totalSizeMB: Math.round((totalSizeBytes / (1024 * 1024)) * 100) / 100,
      };
    } catch (error) {
      console.error("Error getting storage usage:", error);
      throw new Error(
        `Failed to get storage usage: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  /**
   * Find orphaned files that don't have corresponding database records
   * @param userFiles - Array of file paths from the database
   * @param userPrefix - The user prefix to check (e.g., "userId/")
   * @returns Array of orphaned file paths
   */
  static async findOrphanedFiles(
    userFiles: string[],
    userPrefix: string
  ): Promise<string[]> {
    try {
      const [storageFiles] = await this.bucket.getFiles({ prefix: userPrefix });
      const storageFilePaths = storageFiles.map((file) => file.name);

      // Find files in storage that are not in the database
      const orphanedFiles = storageFilePaths.filter(
        (storagePath) => !userFiles.includes(storagePath)
      );

      return orphanedFiles;
    } catch (error) {
      console.error("Error finding orphaned files:", error);
      throw new Error(
        `Failed to find orphaned files: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  /**
   * Clean up orphaned files for a user
   * @param userId - The user ID to clean up files for
   * @param userFiles - Array of file paths that should be kept (from database)
   * @returns Number of files cleaned up
   */
  static async cleanupOrphanedFiles(
    userId: string,
    userFiles: string[]
  ): Promise<number> {
    try {
      const userPrefix = `${userId}/`;
      const orphanedFiles = await this.findOrphanedFiles(userFiles, userPrefix);

      if (orphanedFiles.length === 0) {
        return 0;
      }

      // Delete orphaned files
      await Promise.all(
        orphanedFiles.map((filename) => this.deleteFile(filename))
      );

      console.log(
        `Cleaned up ${orphanedFiles.length} orphaned files for user ${userId}`
      );
      return orphanedFiles.length;
    } catch (error) {
      console.error("Error cleaning up orphaned files:", error);
      throw new Error(
        `Failed to cleanup orphaned files: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  /**
   * Validate bucket configuration and permissions
   * @returns Validation result
   */
  static async validateBucketAccess(): Promise<{
    valid: boolean;
    error?: string;
  }> {
    try {
      // Check if bucket exists
      const [exists] = await this.bucket.exists();
      if (!exists) {
        return {
          valid: false,
          error: `Bucket ${process.env.GOOGLE_CLOUD_STORAGE_BUCKET} does not exist`,
        };
      }

      // Test write permission by creating a test file
      const testFileName = `test-${Date.now()}.txt`;
      const testFile = this.bucket.file(testFileName);

      await testFile.save("test content", {
        metadata: { contentType: "text/plain" },
      });

      // Test read permission
      const [content] = await testFile.download();
      if (content.toString() !== "test content") {
        return {
          valid: false,
          error: "Failed to read test file content",
        };
      }

      // Test delete permission
      await testFile.delete();

      return { valid: true };
    } catch (error) {
      return {
        valid: false,
        error: `Bucket access validation failed: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
      };
    }
  }

  /**
   * Sanitize filename for safe storage
   * @param filename - Original filename
   * @returns Sanitized filename
   */
  static sanitizeFilename(filename: string): string {
    return filename
      .replace(/[^a-zA-Z0-9.-]/g, "_") // Replace special chars with underscore
      .replace(/_{2,}/g, "_") // Replace multiple underscores with single
      .replace(/^_+|_+$/g, "") // Remove leading/trailing underscores
      .substring(0, 200); // Limit length
  }

  /**
   * Generate the canonical storage path for a file within a project namespace.
   * @param originalName - Original filename
   * @param userId - User ID for organization
   * @param projectId - Project ID for organization
   * @returns Storage path scoped to the user/project
   */
  static generateUniqueFilename(
    originalName: string,
    userId: string,
    projectId: string
  ): string {
    const sanitizedName = this.sanitizeFilename(originalName);
    return `${userId}/${projectId}/${sanitizedName}`;
  }

  /**
   * Check if file is an image based on MIME type
   * @param mimeType - File MIME type
   * @returns Whether file is an image
   */
  static isImageFile(mimeType: string): boolean {
    return mimeType.startsWith("image/");
  }

  /**
   * Check if file is a document based on MIME type
   * @param mimeType - File MIME type
   * @returns Whether file is a document
   */
  static isDocumentFile(mimeType: string): boolean {
    const documentTypes = [
      "application/pdf",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "text/plain",
      "text/csv",
      "application/json",
    ];
    return documentTypes.includes(mimeType);
  }

  /**
   * Get file category based on MIME type
   * @param mimeType - File MIME type
   * @returns File category
   */
  static getFileCategory(
    mimeType: string
  ): "image" | "document" | "data" | "other" {
    if (this.isImageFile(mimeType)) return "image";
    if (this.isDocumentFile(mimeType)) return "document";
    if (
      [
        "text/csv",
        "application/json",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      ].includes(mimeType)
    ) {
      return "data";
    }
    return "other";
  }
}
