import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { FileManagementService } from "@/lib/file-management";
import { createErrorResponse, createSuccessResponse } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

/**
 * POST /api/file-management/cleanup
 * Perform comprehensive file cleanup for the authenticated user
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return createErrorResponse("Unauthorized", 401);
    }

    // Apply rate limiting (1 cleanup per 5 minutes per user)
    const rateLimitResult = await rateLimit(
      `cleanup:${session.user.id}`,
      1, // 1 request
      5 * 60 * 1000 // per 5 minutes
    );

    if (!rateLimitResult.success) {
      return createErrorResponse(
        `Rate limit exceeded. Try again in ${Math.ceil(
          rateLimitResult.resetTime / 1000
        )} seconds.`,
        429
      );
    }

    const body = await request.json().catch(() => ({}));
    const {
      dryRun = false,
      maxAgeMonths = 12,
      maxSizeMB = 100,
      includeOrphaned = true,
      includeUnusedProjects = true,
    } = body;

    // Validate parameters
    if (typeof dryRun !== "boolean") {
      return createErrorResponse("dryRun must be a boolean", 400);
    }

    if (
      typeof maxAgeMonths !== "number" ||
      maxAgeMonths < 1 ||
      maxAgeMonths > 60
    ) {
      return createErrorResponse(
        "maxAgeMonths must be a number between 1 and 60",
        400
      );
    }

    if (typeof maxSizeMB !== "number" || maxSizeMB < 1 || maxSizeMB > 1000) {
      return createErrorResponse(
        "maxSizeMB must be a number between 1 and 1000",
        400
      );
    }

    // Perform cleanup
    const result = await FileManagementService.performComprehensiveCleanup(
      session.user.id,
      {
        dryRun,
        maxAgeMonths,
        maxSizeMB,
        includeOrphaned,
        includeUnusedProjects,
      }
    );

    // Log cleanup operation
    console.log("File cleanup completed", {
      userId: session.user.id,
      dryRun,
      filesDeleted: result.summary.filesDeleted,
      sizeFreedMB: result.summary.totalSizeFreedMB,
      success: result.success,
    });

    return createSuccessResponse({
      ...result,
      metadata: {
        userId: session.user.id,
        timestamp: new Date().toISOString(),
        dryRun,
        parameters: {
          maxAgeMonths,
          maxSizeMB,
          includeOrphaned,
          includeUnusedProjects,
        },
      },
    });
  } catch (error) {
    console.error("Error in file cleanup API:", error);
    return createErrorResponse(
      "Failed to perform file cleanup. Please try again.",
      500
    );
  }
}

/**
 * GET /api/file-management/cleanup
 * Get cleanup recommendations without performing actual cleanup
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return createErrorResponse("Unauthorized", 401);
    }

    const { searchParams } = new URL(request.url);
    const maxAgeMonths = parseInt(searchParams.get("maxAgeMonths") || "12");
    const maxSizeMB = parseInt(searchParams.get("maxSizeMB") || "100");
    const includeOrphaned = searchParams.get("includeOrphaned") !== "false";
    const includeUnusedProjects =
      searchParams.get("includeUnusedProjects") !== "false";

    // Validate parameters
    if (maxAgeMonths < 1 || maxAgeMonths > 60) {
      return createErrorResponse("maxAgeMonths must be between 1 and 60", 400);
    }

    if (maxSizeMB < 1 || maxSizeMB > 1000) {
      return createErrorResponse("maxSizeMB must be between 1 and 1000", 400);
    }

    // Get cleanup recommendations (dry run)
    const result = await FileManagementService.performComprehensiveCleanup(
      session.user.id,
      {
        dryRun: true, // Always dry run for GET requests
        maxAgeMonths,
        maxSizeMB,
        includeOrphaned,
        includeUnusedProjects,
      }
    );

    return createSuccessResponse({
      recommendations: result.details.scheduledCleanup,
      orphanedFiles: result.details.orphanedCleanup,
      summary: result.summary,
      nextRecommendedCleanup: result.recommendations.nextCleanupDate,
      parameters: {
        maxAgeMonths,
        maxSizeMB,
        includeOrphaned,
        includeUnusedProjects,
      },
    });
  } catch (error) {
    console.error("Error getting cleanup recommendations:", error);
    return createErrorResponse(
      "Failed to get cleanup recommendations. Please try again.",
      500
    );
  }
}
