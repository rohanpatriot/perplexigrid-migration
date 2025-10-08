import { Storage } from '@google-cloud/storage';

/**
 * Google Cloud Storage service for file upload and management
 * Follows the original PerplexiGrid patterns but uses Google Cloud Storage instead of Supabase Storage
 */
export class CloudStorageService {
  private static storage = new Storage({
    projectId: process.env.GOOGLE_CLOUD_PROJECT_ID,
    keyFilename: process.env.GOOGLE_CLOUD_KEY_FILE,
  });

  private static bucket = this.storage.bucket(process.env.GOOGLE_CLOUD_STORAGE_BUCKET!);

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
    projectId: string
  ): Promise<string> {
    try {
      const timestamp = Date.now();
      const sanitizedFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
      const filename = `${userId}/${projectId}/${timestamp}_${sanitizedFileName}`;
      
      const fileBuffer = Buffer.from(await file.arrayBuffer());
      const cloudFile = this.bucket.file(filename);

      await cloudFile.save(fileBuffer, {
        metadata: {
          contentType: file.type,
          metadata: {
            originalName: file.name,
            uploadedBy: userId,
            projectId,
            uploadedAt: new Date().toISOString(),
          },
        },
        resumable: false, // Use simple upload for smaller files
      });

      return filename;
    } catch (error) {
      console.error('Error uploading file to Google Cloud Storage:', error);
      throw new Error(`Failed to upload file: ${error instanceof Error ? error.message : 'Unknown error'}`);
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
      console.error('Error deleting file from Google Cloud Storage:', error);
      throw new Error(`Failed to delete file: ${error instanceof Error ? error.message : 'Unknown error'}`);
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
  static async getSignedUrl(filename: string, expiresInMinutes: number = 60): Promise<string> {
    try {
      const [url] = await this.bucket.file(filename).getSignedUrl({
        action: 'read',
        expires: Date.now() + expiresInMinutes * 60 * 1000,
      });
      return url;
    } catch (error) {
      console.error('Error generating signed URL:', error);
      throw new Error(`Failed to generate signed URL: ${error instanceof Error ? error.message : 'Unknown error'}`);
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
      console.error('Error checking file existence:', error);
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
        size: parseInt(metadata.size || '0'),
        contentType: metadata.contentType,
        created: metadata.timeCreated,
        updated: metadata.updated,
        originalName: metadata.metadata?.originalName,
        uploadedBy: metadata.metadata?.uploadedBy,
        projectId: metadata.metadata?.projectId,
      };
    } catch (error) {
      console.error('Error getting file metadata:', error);
      throw new Error(`Failed to get file metadata: ${error instanceof Error ? error.message : 'Unknown error'}`);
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
      return files.map(file => file.name);
    } catch (error) {
      console.error('Error listing files:', error);
      throw new Error(`Failed to list files: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Validate file before upload
   * @param file - The file to validate
   * @param maxSizeBytes - Maximum file size in bytes (default: 50MB)
   * @param allowedTypes - Array of allowed MIME types (default: common file types)
   * @returns Validation result
   */
  static validateFile(
    file: File,
    maxSizeBytes: number = 50 * 1024 * 1024, // 50MB
    allowedTypes: string[] = [
      'text/plain',
      'text/csv',
      'application/json',
      'application/pdf',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
    ]
  ): { valid: boolean; error?: string } {
    // Check file size
    if (file.size > maxSizeBytes) {
      return {
        valid: false,
        error: `File size exceeds maximum allowed size of ${Math.round(maxSizeBytes / (1024 * 1024))}MB`,
      };
    }

    // Check file type
    if (!allowedTypes.includes(file.type)) {
      return {
        valid: false,
        error: `File type ${file.type} is not allowed. Allowed types: ${allowedTypes.join(', ')}`,
      };
    }

    // Check file name
    if (!file.name || file.name.length > 255) {
      return {
        valid: false,
        error: 'File name is required and must be less than 255 characters',
      };
    }

    return { valid: true };
  }
}