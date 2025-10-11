import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { FileManagementService } from "@/lib/file-management";
import { createErrorResponse, createSuccessResponse } from "@/lib/api-response";

/**
 * GET /api/file-management/dashboard
 * Get comprehensive file management dashboard data for the authenticated user
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return createErrorResponse("Unauthorized", 401);
    }

    // Get dashboard data
    const dashboardData =
      await FileManagementService.getFileManagementDashboard(session.user.id);

    // Get system health for this user
    const healthCheck = await FileManagementService.validateSystemHealth(
      session.user.id
    );

    return createSuccessResponse({
      ...dashboardData,
      systemHealth: {
        healthy: healthCheck.healthy,
        issues: healthCheck.issues,
        summary: healthCheck.summary,
      },
      metadata: {
        userId: session.user.id,
        timestamp: new Date().toISOString(),
        dataFreshness: "real-time",
      },
    });
  } catch (error) {
    console.error("Error getting file management dashboard:", error);
    return createErrorResponse(
      "Failed to get file management dashboard. Please try again.",
      500
    );
  }
}
