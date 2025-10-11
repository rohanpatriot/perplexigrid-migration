import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { FileAccessControlService } from "@/lib/file-management";
import { createErrorResponse, createSuccessResponse } from "@/lib/api-response";

/**
 * GET /api/file-management/files
 * Get all files accessible to the authenticated user with pagination and filtering
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return createErrorResponse("Unauthorized", 401);
    }

    const { searchParams } = new URL(request.url);

    // Parse query parameters
    const includeShared = searchParams.get("includeShared") !== "false";
    const projectId = searchParams.get("projectId") || undefined;
    const limit = Math.min(parseInt(searchParams.get("limit") || "50"), 100); // Max 100
    const offset = Math.max(parseInt(searchParams.get("offset") || "0"), 0);

    // Validate parameters
    if (limit < 1 || limit > 100) {
      return createErrorResponse("limit must be between 1 and 100", 400);
    }

    if (offset < 0) {
      return createErrorResponse("offset must be non-negative", 400);
    }

    if (projectId && typeof projectId !== "string") {
      return createErrorResponse("projectId must be a string", 400);
    }

    // Get accessible files
    const result = await FileAccessControlService.getUserAccessibleFiles(
      session.user.id,
      {
        includeShared,
        projectId,
        limit,
        offset,
      }
    );

    return createSuccessResponse({
      files: result.files,
      pagination: {
        totalCount: result.totalCount,
        limit,
        offset,
        hasMore: result.hasMore,
        nextOffset: result.hasMore ? offset + limit : null,
      },
      filters: {
        includeShared,
        projectId,
      },
      metadata: {
        userId: session.user.id,
        timestamp: new Date().toISOString(),
        requestedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error("Error getting user files:", error);
    return createErrorResponse("Failed to get files. Please try again.", 500);
  }
}
