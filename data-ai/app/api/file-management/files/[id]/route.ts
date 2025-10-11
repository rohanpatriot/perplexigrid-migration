import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { FileManagementService } from "@/lib/file-management";
import { createErrorResponse, createSuccessResponse } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

/**
 * DELETE /api/file-management/files/[id]
 * Securely delete a file with comprehensive cleanup and audit trail
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return createErrorResponse("Unauthorized", 401);
    }

    const dataSourceId = params.id;
    if (!dataSourceId || typeof dataSourceId !== "string") {
      return createErrorResponse("Invalid file ID", 400);
    }

    // Apply rate limiting (10 deletions per minute per user)
    const rateLimitResult = await rateLimit(
      `file-delete:${session.user.id}`,
      10, // 10 requests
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

    // Get request metadata for audit trail
    const userAgent = request.headers.get("user-agent") || undefined;
    const forwardedFor = request.headers.get("x-forwarded-for");
    const ipAddress =
      forwardedFor?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      undefined;

    const body = await request.json().catch(() => ({}));
    const { reason } = body;

    // Perform secure deletion
    const result = await FileManagementService.deleteFileSecurely(
      dataSourceId,
      session.user.id,
      {
        userAgent,
        ipAddress,
        reason: typeof reason === "string" ? reason : undefined,
      }
    );

    if (!result.success) {
      return createErrorResponse(result.error || "Failed to delete file", 400);
    }

    // Log successful deletion
    console.log("File deleted successfully", {
      userId: session.user.id,
      dataSourceId,
      deletedFile: result.deletedFile,
      reason,
      timestamp: result.auditTrail.timestamp,
    });

    return createSuccessResponse({
      message: "File deleted successfully",
      deletedFile: result.deletedFile,
      auditTrail: result.auditTrail,
      metadata: {
        userId: session.user.id,
        dataSourceId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error("Error deleting file:", error);
    return createErrorResponse("Failed to delete file. Please try again.", 500);
  }
}

/**
 * GET /api/file-management/files/[id]
 * Get secure access URL for a file with usage tracking
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return createErrorResponse("Unauthorized", 401);
    }

    const dataSourceId = params.id;
    if (!dataSourceId || typeof dataSourceId !== "string") {
      return createErrorResponse("Invalid file ID", 400);
    }

    // Apply rate limiting (100 file accesses per minute per user)
    const rateLimitResult = await rateLimit(
      `file-access:${session.user.id}`,
      100, // 100 requests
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

    // Get query parameters
    const { searchParams } = new URL(request.url);
    const accessType =
      (searchParams.get("type") as
        | "view"
        | "download"
        | "reference"
        | "ai_processing") || "view";
    const projectId = searchParams.get("projectId") || undefined;
    const widgetId = searchParams.get("widgetId") || undefined;
    const sessionId = searchParams.get("sessionId") || undefined;

    // Get request metadata
    const userAgent = request.headers.get("user-agent") || undefined;
    const forwardedFor = request.headers.get("x-forwarded-for");
    const ipAddress =
      forwardedFor?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      undefined;

    // First, get the data source to find the file path
    const { DataSourceRepository } = await import(
      "@/lib/repositories/data-source"
    );
    const dataSource = await DataSourceRepository.findById(dataSourceId);

    if (!dataSource) {
      return createErrorResponse("File not found", 404);
    }

    if (dataSource.isLink) {
      return createErrorResponse(
        "Cannot generate access URL for link-based data sources",
        400
      );
    }

    // Get secure access to the file
    const result = await FileManagementService.accessFileSecurely(
      dataSource.path,
      session.user.id,
      accessType,
      {
        userAgent,
        ipAddress,
        projectId: projectId || dataSource.projectId,
        widgetId,
        sessionId,
      }
    );

    if (!result.success) {
      return createErrorResponse(result.error || "Access denied", 403);
    }

    return createSuccessResponse({
      url: result.url,
      expiresAt: result.expiresAt,
      permissions: result.permissions,
      file: {
        id: dataSource.id,
        name: dataSource.name,
        path: dataSource.path,
        createdAt: dataSource.createdAt,
        projectId: dataSource.projectId,
      },
      access: {
        type: accessType,
        timestamp: new Date().toISOString(),
        expiresIn: "1 hour",
      },
      metadata: {
        userId: session.user.id,
        dataSourceId,
        accessType,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error("Error accessing file:", error);
    return createErrorResponse("Failed to access file. Please try again.", 500);
  }
}
