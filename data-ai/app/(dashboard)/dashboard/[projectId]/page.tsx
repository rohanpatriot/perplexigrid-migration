"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { MessageSquare, Database, Share, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DashboardGrid } from "@/components/dashboard/dashboard-grid";
import { ChatPanel } from "@/components/chat/chat-panel";
import { DataSourcesPanel } from "@/components/data-sources/data-sources-panel";
import { ExportDialog } from "@/components/dashboard/export-dialog";
import { useProject } from "@/hooks/use-project";
import { useWidgets } from "@/hooks/use-widgets";
import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";
import { toast } from "sonner";
import { WidgetConfig } from "@/lib/widgets/types";
import { ShareDialog } from "@/components/dashboard/share-dialog";

export default function DashboardPage() {
  const params = useParams();
  const projectId = params.projectId as string;

  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isDataSourcesOpen, setIsDataSourcesOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isDashboardLoading, setIsDashboardLoading] = useState(false);
  const [pendingReference, setPendingReference] = useState<{
    id: string;
    name?: string;
  } | null>(null);
  const [isShareOpen, setIsShareOpen] = useState(false);

  const { project, isLoading: isProjectLoading } = useProject(projectId);
  const {
    widgets,
    isLoading: isWidgetsLoading,
    updateWidgetLayout,
    refreshWidgets,
    deleteWidget,
  } = useWidgets(projectId);

  // Callback to refresh widgets after AI response
  const handleWidgetsUpdated = () => {
    refreshWidgets();
  };

  // Refresh widgets when dashboard loading completes (AI generated new widgets)
  useEffect(() => {
    if (!isDashboardLoading) {
      refreshWidgets();
    }
  }, [isDashboardLoading, refreshWidgets]);

  const handleLayoutChange = async (updatedWidgets: WidgetConfig[]) => {
    try {
      await updateWidgetLayout(updatedWidgets);
    } catch (error) {
      console.error("Failed to update widget layout:", error);
      toast.error("Failed to save layout changes");
    }
  };

  const resolveWidgetReference = (widgetId: string) => {
    const widget = (widgets ?? []).find((item) => item.id === widgetId);
    if (!widget) return null;

    return {
      id: widget.id,
      name: widget.name || (widget.data as { title?: string })?.title,
    };
  };

  const handleWidgetEdit = (widgetId: string) => {
    const reference = resolveWidgetReference(widgetId);
    if (!reference) {
      toast.error("Unable to locate widget details for editing.");
      return;
    }

    setPendingReference(reference);
    setIsChatOpen(true);
    toast.info("Describe the changes you want to make to this widget.");
  };

  const handleWidgetDelete = async (widgetId: string) => {
    try {
      await deleteWidget(widgetId);
      await refreshWidgets();
      toast.success("Widget deleted.");
    } catch (error) {
      console.error("Failed to delete widget:", error);
      toast.error("Failed to delete widget. Please try again.");
    }
  };

  const handleWidgetReference = (widgetId: string) => {
    const reference = resolveWidgetReference(widgetId);
    if (!reference) {
      toast.error("Unable to reference this widget.");
      return;
    }

    setPendingReference(reference);
    setIsChatOpen(true);
    toast.message("Widget referenced in chat.");
  };

  const handleShare = () => {
    setIsShareOpen(true);
  };

  if (isProjectLoading) {
    return <DashboardSkeleton />;
  }

  if (!project) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <h2 className="text-2xl font-semibold mb-2">Project not found</h2>
          <p className="text-muted-foreground">
            The project you&apos;re looking for doesn&apos;t exist or you don&apos;t have
            access to it.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen">
      {/* Dashboard Header */}
      <div className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex items-center justify-between px-4 py-3">
          <div>
            <h1 className="text-xl font-semibold">{project.name}</h1>
            {project.description && (
              <p className="text-sm text-muted-foreground">
                {project.description}
              </p>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsDataSourcesOpen(true)}
              className="hidden sm:flex"
            >
              <Database className="mr-2 h-4 w-4" />
              Data Sources
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleShare}
              className="hidden sm:flex"
            >
              <Share className="mr-2 h-4 w-4" />
              Share
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsExportOpen(true)}
              className="hidden sm:flex"
            >
              <Download className="mr-2 h-4 w-4" />
              Export
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsChatOpen(true)}
            >
              <MessageSquare className="mr-2 h-4 w-4" />
              <span className="hidden sm:inline">Chat</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Dashboard Grid */}
        <div className="flex-1 overflow-auto">
          <div className="p-4">
            {isWidgetsLoading ? (
              <DashboardSkeleton />
            ) : (
              <DashboardGrid
                projectId={projectId}
                initialWidgets={widgets ?? []}
                onLayoutChange={handleLayoutChange}
                onWidgetEdit={handleWidgetEdit}
                onWidgetDelete={handleWidgetDelete}
                onWidgetReference={handleWidgetReference}
                readonly={false}
              />
            )}
          </div>
        </div>

        {/* Chat Panel */}
        <ChatPanel
          isOpen={isChatOpen}
          onClose={() => setIsChatOpen(false)}
          projectId={projectId}
          onDashboardLoading={setIsDashboardLoading}
          onWidgetsUpdated={handleWidgetsUpdated}
          referencedWidgetRequest={pendingReference}
          onReferenceConsumed={() => setPendingReference(null)}
        />
      </div>

      {/* Data Sources Panel */}
      <DataSourcesPanel
        isOpen={isDataSourcesOpen}
        onClose={() => setIsDataSourcesOpen(false)}
        projectId={projectId}
        dashboardLoading={isDashboardLoading}
      />

      {/* Export Dialog */}
      <ExportDialog
        open={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        project={project}
        widgets={widgets || []}
      />

      {/* Share Dialog */}
      <ShareDialog
        open={isShareOpen}
        onOpenChange={setIsShareOpen}
        projectId={projectId}
      />
    </div>
  );
}
