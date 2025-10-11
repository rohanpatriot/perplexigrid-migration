"use client";

import { useState, useEffect } from "react";
import { Plus, Database } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { DataSourcesList } from "./data-sources-list";
import { AddDataSourceDialog } from "./add-data-source-dialog";
import { DeleteDataSourceDialog } from "./delete-data-source-dialog";
import { useDataSources } from "@/hooks/use-data-sources";
import { useDataSourceDialogs } from "@/hooks/use-data-source-dialogs";
import { cn } from "@/lib/utils";

interface DataSourcesPanelProps {
  isOpen: boolean;
  onClose: () => void;
  projectId?: string;
  dashboardLoading?: boolean;
}

export function DataSourcesPanel({
  isOpen,
  onClose,
  projectId,
  dashboardLoading = false,
}: DataSourcesPanelProps) {
  const { dataSources, isLoading, refreshDataSources } =
    useDataSources(projectId);
  const {
    addDialog,
    deleteDialog,
    openAddDialog,
    closeAddDialog,
    openDeleteDialog,
    closeDeleteDialog,
    handleAddDataSource,
    handleDeleteDataSource,
    handleUpdateDataSource,
  } = useDataSourceDialogs({ projectId, onSuccess: refreshDataSources });

  // Refresh data sources when dashboard is loading (AI might have added new sources)
  useEffect(() => {
    if (dashboardLoading) {
      refreshDataSources();
    }
  }, [dashboardLoading, refreshDataSources]);

  // Refresh when panel opens
  useEffect(() => {
    if (isOpen) {
      refreshDataSources();
    }
  }, [isOpen, refreshDataSources]);

  const PanelContent = () => (
    <div className="flex flex-col h-full">
      {/* Header */}
      <SheetHeader className="px-6 py-4 border-b">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Database className="h-5 w-5" />
            <SheetTitle>Data Sources</SheetTitle>
          </div>
          <Button onClick={openAddDialog} size="sm">
            <Plus className="mr-2 h-4 w-4" />
            <span className="hidden sm:inline">Add data source</span>
            <span className="sm:hidden">Add</span>
          </Button>
        </div>
      </SheetHeader>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        <DataSourcesList
          dataSources={dataSources || []}
          isLoading={isLoading}
          onEdit={handleUpdateDataSource}
          onDelete={openDeleteDialog}
        />
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile sheet */}
      <Sheet open={isOpen} onOpenChange={onClose}>
        <SheetContent side="right" className="w-full sm:w-96 p-0">
          <PanelContent />
        </SheetContent>
      </Sheet>

      {/* Desktop panel - could be implemented as a sidebar */}
      <div
        className={cn(
          "hidden lg:flex lg:flex-col lg:w-96 lg:border-l lg:bg-background",
          isOpen ? "lg:block" : "lg:hidden"
        )}
      >
        <PanelContent />
      </div>

      {/* Dialogs */}
      <AddDataSourceDialog
        open={addDialog.open}
        name={addDialog.name}
        sourceType={addDialog.sourceType}
        url={addDialog.url}
        file={addDialog.file}
        onNameChange={addDialog.setName}
        onSourceTypeChange={addDialog.setSourceType}
        onUrlChange={addDialog.setUrl}
        onFileChange={addDialog.setFile}
        onClose={closeAddDialog}
        onConfirm={handleAddDataSource}
        isLoading={addDialog.isLoading}
        error={addDialog.error}
      />

      <DeleteDataSourceDialog
        open={deleteDialog.open}
        dataSource={deleteDialog.dataSource}
        onClose={closeDeleteDialog}
        onConfirm={handleDeleteDataSource}
        isLoading={deleteDialog.isLoading}
      />
    </>
  );
}
