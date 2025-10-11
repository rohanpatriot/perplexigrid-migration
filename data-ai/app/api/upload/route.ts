import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { CloudStorageService } from "@/lib/storage/google-cloud";
import { DataSourceRepository } from "@/lib/repositories/data-source";
import { ProjectRepository } from "@/lib/repositories/project";
import { createErrorResponse, createSuccessResponse } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

/**
 * POST /api/upload
 * Upload a file to Google Cloud Storage and create a data source record
 */
export async function POST(request: NextRequest) {
  const startTime = Date.now();
  const uploadMetrics = {
    userId: "",
    projectId: "",
    fileName: "",
    fileSize: 0,
    success: false,
    errorType: "",
    duration: 0,
  };

  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      uploadMetrics.errorType = "unauthorized";
      return createErrorResponse("Unauthorized", 401);
    }

    uploadMetrics.userId = session.user.id;

    // Apply rate limiting (5 uploads per minute per user)
    const rateLimitResult = await rateLimit(
      `upload:${session.user.id}`,
      5, // 5 requests
      60 * 1000 // per minute
    );

    if (!rateLimitResult.success) {
      return createErrorResponse(
        `Rate limit exceeded. Try again in ${Math.ceil(
          rateLimitResult.resetTime / 1000
        )} seconds.`,
        429
      );
    }

    // Parse form data with size limits
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch (error) {
      return createErrorResponse("Invalid form data or request too large", 400);
    }

    const file = formData.get("file") as File;
    const projectId = formData.get("projectId") as string;
    const name = formData.get("name") as string;

    // Update metrics
    uploadMetrics.projectId = projectId || "";
    uploadMetrics.fileName = file?.name || "";
    uploadMetrics.fileSize = file?.size || 0;

    // Validate required fields
    if (!file) {
      uploadMetrics.errorType = "no_file";
      return createErrorResponse("No file provided", 400);
    }

    if (!projectId) {
      uploadMetrics.errorType = "no_project_id";
      return createErrorResponse("Project ID is required", 400);
    }

    // Additional security validation
    if (typeof projectId !== "string" || projectId.length > 100) {
      return createErrorResponse("Invalid project ID format", 400);
    }

    if (name && (typeof name !== "string" || name.length > 255)) {
      return createErrorResponse(
        "File name must be less than 255 characters",
        400
      );
    }

    // Verify user owns the project and project is active
    const project = await ProjectRepository.findByIdAndUserId(
      projectId,
      session.user.id
    );
    if (!project) {
      return createErrorResponse(
        "Project not found or you don't have permission to upload files to this project",
        404
      );
    }

    // Check if project has reached data source limit (optional business rule)
    const maxDataSourcesPerProject = 100; // Configurable limit
    if (project.sourcesCount >= maxDataSourcesPerProject) {
      return createErrorResponse(
        `Project has reached the maximum limit of ${maxDataSourcesPerProject} data sources`,
        409
      );
    }

    // Enhanced file validation with content type verification
    const validation = CloudStorageService.validateFile(file);
    if (!validation.valid) {
      return createErrorResponse(validation.error!, 400);
    }

    // Advanced content validation (magic number checking)
    const contentValidation = await CloudStorageService.validateFileContent(
      file
    );
    if (!contentValidation.valid) {
      return createErrorResponse(contentValidation.error!, 400);
    }

    // Sanitize filename and generate unique storage path
    const sanitizedFileName = CloudStorageService.sanitizeFilename(
      name || file.name
    );
    if (!sanitizedFileName || sanitizedFileName.length === 0) {
      uploadMetrics.errorType = "invalid_filename";
      return createErrorResponse("Invalid file name after sanitization", 400);
    }

    // Check user storage quota (optional - can be configured per user)
    const userStorageUsage = await CloudStorageService.getStorageUsage(
      `${session.user.id}/`
    );
    const maxStorageBytes = 1024 * 1024 * 1024; // 1GB per user (configurable)

    if (userStorageUsage.totalSizeBytes + file.size > maxStorageBytes) {
      return createErrorResponse(
        `Storage quota exceeded. Current usage: ${
          userStorageUsage.totalSizeMB
        }MB, limit: ${Math.round(maxStorageBytes / (1024 * 1024))}MB`,
        413
      );
    }

    // Determine final storage path for the file
    const storagePath = CloudStorageService.generateUniqueFilename(
      sanitizedFileName,
      session.user.id,
      projectId
    );

    // Check for duplicate files in the project using final storage path
    const existingDataSource = await DataSourceRepository.existsByPath(
      projectId,
      storagePath
    );
    if (existingDataSource) {
      return createErrorResponse(
        "A file with this name already exists in the project",
        409
      );
    }

    // Upload file using the unique filename
    const filename = await CloudStorageService.uploadFile(
      file,
      session.user.id,
      projectId,
      storagePath
    );

    // Create data source record
    const dataSource = await DataSourceRepository.createFile({
      name: sanitizedFileName,
      path: filename,
      projectId,
      addedByAI: false,
    });

    // Get public URL for the file
    const publicUrl = CloudStorageService.getPublicUrl(filename);

    // Mark upload as successful
    uploadMetrics.success = true;
    uploadMetrics.duration = Date.now() - startTime;

    // Log successful upload
    console.log("File upload successful", {
      userId: session.user.id,
      projectId,
      fileName: sanitizedFileName,
      fileSize: file.size,
      duration: uploadMetrics.duration,
    });

    return createSuccessResponse(
      {
        dataSource,
        filename,
        publicUrl,
        message: "File uploaded successfully",
        metadata: {
          originalName: file.name,
          sanitizedName: sanitizedFileName,
          size: file.size,
          type: file.type,
          detectedType: contentValidation.detectedType,
          uploadedAt: new Date().toISOString(),
          userId: session.user.id,
          projectId,
          uploadDuration: uploadMetrics.duration,
        },
        security: {
          contentValidated: true,
          magicNumberChecked: true,
          pathTraversalProtected: true,
          duplicateChecked: true,
        },
      },
      201
    );
  } catch (error) {
    uploadMetrics.duration = Date.now() - startTime;
    uploadMetrics.errorType =
      error instanceof Error ? error.message.substring(0, 50) : "unknown_error";

    console.error("Error uploading file:", {
      error: error instanceof Error ? error.message : "Unknown error",
      userId: uploadMetrics.userId,
      projectId: uploadMetrics.projectId,
      fileName: uploadMetrics.fileName,
      fileSize: uploadMetrics.fileSize,
      duration: uploadMetrics.duration,
    });

    // Provide more specific error messages
    if (error instanceof Error) {
      if (error.message.includes("File size exceeds")) {
        return createErrorResponse(error.message, 413);
      }
      if (
        error.message.includes("File type") &&
        error.message.includes("not allowed")
      ) {
        return createErrorResponse(error.message, 415);
      }
      if (error.message.includes("Storage quota")) {
        return createErrorResponse(error.message, 413);
      }
      if (error.message.includes("Rate limit")) {
        return createErrorResponse(error.message, 429);
      }
      if (error.message.includes("Project not found")) {
        return createErrorResponse(error.message, 404);
      }
      if (
        error.message.includes("duplicate") ||
        error.message.includes("already exists")
      ) {
        return createErrorResponse(error.message, 409);
      }
      if (
        error.message.includes("malicious") ||
        error.message.includes("suspicious")
      ) {
        return createErrorResponse(
          "File rejected due to security concerns",
          400
        );
      }
    }

    return createErrorResponse("Failed to upload file. Please try again.", 500);
  }
}

/**
 * GET /api/upload
 * Get upload configuration and limits
 */
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return createErrorResponse("Unauthorized", 401);
    }

    // Get current user storage usage
    const userStorageUsage = await CloudStorageService.getStorageUsage(
      `${session.user.id}/`
    );
    const maxStorageBytes = 1024 * 1024 * 1024; // 1GB per user
    const remainingStorageBytes =
      maxStorageBytes - userStorageUsage.totalSizeBytes;

    return createSuccessResponse({
      maxFileSize: 50 * 1024 * 1024, // 50MB
      maxFilenameLength: 255,
      maxStoragePerUser: maxStorageBytes,
      allowedTypes: [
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
      ],
      allowedExtensions: [
        ".txt",
        ".csv",
        ".json",
        ".pdf",
        ".xls",
        ".xlsx",
        ".jpg",
        ".jpeg",
        ".png",
        ".gif",
        ".webp",
      ],
      rateLimit: {
        maxUploadsPerMinute: 5,
        windowMs: 60000,
      },
      currentUsage: {
        fileCount: userStorageUsage.fileCount,
        totalSizeBytes: userStorageUsage.totalSizeBytes,
        totalSizeMB: userStorageUsage.totalSizeMB,
        remainingBytes: Math.max(0, remainingStorageBytes),
        remainingMB: Math.max(
          0,
          Math.round((remainingStorageBytes / (1024 * 1024)) * 100) / 100
        ),
        quotaPercentUsed: Math.round(
          (userStorageUsage.totalSizeBytes / maxStorageBytes) * 100
        ),
      },
      security: {
        virusScanning: false, // Could be enabled with additional service
        contentValidation: true,
        magicNumberValidation: true,
        pathTraversalProtection: true,
        duplicateDetection: true,
        executableFileBlocking: true,
        suspiciousContentDetection: true,
        rateLimiting: true,
      },
      validation: {
        maxFileSize: 50 * 1024 * 1024, // 50MB
        maxFilenameLength: 255,
        allowedMimeTypes: [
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
        ],
        blockedExtensions: [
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
        ],
      },
    });
  } catch (error) {
    console.error("Error getting upload configuration:", error);
    return createErrorResponse(error, 500);
  }
}
