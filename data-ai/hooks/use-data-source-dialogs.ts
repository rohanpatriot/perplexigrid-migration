"use client";

import { useState, useCallback } from "react";
import { toast } from "sonner";

interface DataSource {
  id: string;
  name: string;
  path: string;
  isLink: boolean;
  addedByAi: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface UseDataSourceDialogsProps {
  projectId?: string;
  onSuccess?: () => void;
}

export function useDataSourceDialogs({
  projectId,
  onSuccess,
}: UseDataSourceDialogsProps = {}) {
  // Add dialog state
  const [addDialog, setAddDialog] = useState({
    open: false,
    name: "",
    sourceType: "file" as "file" | "url",
    url: "",
    file: null as File | null,
    isLoading: false,
    error: null as string | null,
  });

  // Delete dialog state
  const [deleteDialog, setDeleteDialog] = useState({
    open: false,
    dataSource: null as DataSource | null,
    isLoading: false,
  });

  // Add dialog actions
  const openAddDialog = useCallback(() => {
    setAddDialog({
      open: true,
      name: "",
      sourceType: "file",
      url: "",
      file: null,
      isLoading: false,
      error: null,
    });
  }, []);

  const closeAddDialog = useCallback(() => {
    setAddDialog((prev) => ({ ...prev, open: false }));
    // Reset form after animation
    setTimeout(() => {
      setAddDialog({
        open: false,
        name: "",
        sourceType: "file",
        url: "",
        file: null,
        isLoading: false,
        error: null,
      });
    }, 200);
  }, []);

  // Delete dialog actions
  const openDeleteDialog = useCallback((dataSource: DataSource) => {
    setDeleteDialog({
      open: true,
      dataSource,
      isLoading: false,
    });
  }, []);

  const closeDeleteDialog = useCallback(() => {
    setDeleteDialog({
      open: false,
      dataSource: null,
      isLoading: false,
    });
  }, []);

  // API actions
  const handleAddDataSource = useCallback(async () => {
    if (!projectId || !addDialog.name.trim()) return;

    setAddDialog((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      const formData = new FormData();
      formData.append("name", addDialog.name.trim());
      formData.append("projectId", projectId);

      if (addDialog.sourceType === "file" && addDialog.file) {
        formData.append("file", addDialog.file);
        formData.append("isLink", "false");
      } else if (addDialog.sourceType === "url" && addDialog.url.trim()) {
        formData.append("path", addDialog.url.trim());
        formData.append("isLink", "true");
      } else {
        throw new Error("Please provide either a file or URL");
      }

      const response = await fetch(`/api/projects/${projectId}/datasources`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to add data source");
      }

      toast.success("Data source added successfully!");
      closeAddDialog();
      onSuccess?.();
    } catch (error) {
      console.error("Failed to add data source:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Failed to add data source";
      setAddDialog((prev) => ({ ...prev, error: errorMessage }));
    } finally {
      setAddDialog((prev) => ({ ...prev, isLoading: false }));
    }
  }, [
    projectId,
    addDialog.name,
    addDialog.sourceType,
    addDialog.file,
    addDialog.url,
    closeAddDialog,
    onSuccess,
  ]);

  const handleDeleteDataSource = useCallback(async () => {
    if (!projectId || !deleteDialog.dataSource) return;

    setDeleteDialog((prev) => ({ ...prev, isLoading: true }));

    try {
      const response = await fetch(
        `/api/projects/${projectId}/datasources/${deleteDialog.dataSource.id}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to delete data source");
      }

      toast.success("Data source deleted successfully");
      closeDeleteDialog();
      onSuccess?.();
    } catch (error) {
      console.error("Failed to delete data source:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to delete data source"
      );
    } finally {
      setDeleteDialog((prev) => ({ ...prev, isLoading: false }));
    }
  }, [projectId, deleteDialog.dataSource, closeDeleteDialog, onSuccess]);

  const handleUpdateDataSource = useCallback(
    async (id: string, newName: string) => {
      if (!projectId) return;

      try {
        const response = await fetch(
          `/api/projects/${projectId}/datasources/${id}`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ name: newName }),
          }
        );

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error || "Failed to update data source");
        }

        toast.success("Data source updated successfully");
        onSuccess?.();
      } catch (error) {
        console.error("Failed to update data source:", error);
        toast.error(
          error instanceof Error
            ? error.message
            : "Failed to update data source"
        );
        throw error; // Re-throw so the component can handle it
      }
    },
    [projectId, onSuccess]
  );

  return {
    // Dialog states
    addDialog: {
      ...addDialog,
      setName: (name: string) => setAddDialog((prev) => ({ ...prev, name })),
      setSourceType: (sourceType: "file" | "url") =>
        setAddDialog((prev) => ({ ...prev, sourceType })),
      setUrl: (url: string) => setAddDialog((prev) => ({ ...prev, url })),
      setFile: (file: File) => setAddDialog((prev) => ({ ...prev, file })),
    },
    deleteDialog,

    // Dialog actions
    openAddDialog,
    closeAddDialog,
    openDeleteDialog,
    closeDeleteDialog,

    // API actions
    handleAddDataSource,
    handleDeleteDataSource,
    handleUpdateDataSource,
  };
}
