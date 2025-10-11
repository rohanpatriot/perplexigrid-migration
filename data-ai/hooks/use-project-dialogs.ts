'use client';

import { useState, useCallback } from 'react';
import { toast } from 'sonner';

interface Project {
  id: string;
  name: string;
  description?: string;
  sourcesCount: number;
  widgetsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

interface UseProjectDialogsProps {
  onSuccess?: () => void;
}

export function useProjectDialogs({ onSuccess }: UseProjectDialogsProps = {}) {
  // Add dialog state
  const [addDialog, setAddDialog] = useState({
    open: false,
    name: '',
    description: '',
    isLoading: false,
  });

  // Edit dialog state
  const [editDialog, setEditDialog] = useState({
    open: false,
    project: null as Project | null,
    name: '',
    description: '',
    isLoading: false,
  });

  // Delete dialog state
  const [deleteDialog, setDeleteDialog] = useState({
    open: false,
    project: null as Project | null,
    isLoading: false,
  });

  // Add dialog actions
  const openAddDialog = useCallback(() => {
    setAddDialog({
      open: true,
      name: '',
      description: '',
      isLoading: false,
    });
  }, []);

  const closeAddDialog = useCallback(() => {
    setAddDialog(prev => ({ ...prev, open: false }));
    // Reset form after animation
    setTimeout(() => {
      setAddDialog({
        open: false,
        name: '',
        description: '',
        isLoading: false,
      });
    }, 200);
  }, []);

  // Edit dialog actions
  const openEditDialog = useCallback((project: Project) => {
    setEditDialog({
      open: true,
      project,
      name: project.name,
      description: project.description || '',
      isLoading: false,
    });
  }, []);

  const closeEditDialog = useCallback(() => {
    setEditDialog(prev => ({ ...prev, open: false }));
    // Reset form after animation
    setTimeout(() => {
      setEditDialog({
        open: false,
        project: null,
        name: '',
        description: '',
        isLoading: false,
      });
    }, 200);
  }, []);

  // Delete dialog actions
  const openDeleteDialog = useCallback((project: Project) => {
    setDeleteDialog({
      open: true,
      project,
      isLoading: false,
    });
  }, []);

  const closeDeleteDialog = useCallback(() => {
    setDeleteDialog({
      open: false,
      project: null,
      isLoading: false,
    });
  }, []);

  // API actions
  const handleAddProject = useCallback(async () => {
    if (!addDialog.name.trim()) return;

    setAddDialog(prev => ({ ...prev, isLoading: true }));

    try {
      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: addDialog.name.trim(),
          description: addDialog.description.trim(),
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to create project');
      }

      toast.success('Project created successfully!');
      closeAddDialog();
      onSuccess?.();
    } catch (error) {
      console.error('Failed to create project:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to create project');
    } finally {
      setAddDialog(prev => ({ ...prev, isLoading: false }));
    }
  }, [addDialog.name, addDialog.description, closeAddDialog, onSuccess]);

  const handleEditProject = useCallback(async () => {
    if (!editDialog.project || !editDialog.name.trim()) return;

    setEditDialog(prev => ({ ...prev, isLoading: true }));

    try {
      const response = await fetch(`/api/projects/${editDialog.project.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: editDialog.name.trim(),
          description: editDialog.description.trim(),
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update project');
      }

      toast.success('Project updated successfully!');
      closeEditDialog();
      onSuccess?.();
    } catch (error) {
      console.error('Failed to update project:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to update project');
    } finally {
      setEditDialog(prev => ({ ...prev, isLoading: false }));
    }
  }, [editDialog.project, editDialog.name, editDialog.description, closeEditDialog, onSuccess]);

  const handleDeleteProject = useCallback(async () => {
    if (!deleteDialog.project) return;

    setDeleteDialog(prev => ({ ...prev, isLoading: true }));

    try {
      const response = await fetch(`/api/projects/${deleteDialog.project.id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to delete project');
      }

      toast.success('Project deleted successfully');
      closeDeleteDialog();
      onSuccess?.();
    } catch (error) {
      console.error('Failed to delete project:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to delete project');
    } finally {
      setDeleteDialog(prev => ({ ...prev, isLoading: false }));
    }
  }, [deleteDialog.project, closeDeleteDialog, onSuccess]);

  return {
    // Dialog states
    addDialog: {
      ...addDialog,
      setName: (name: string) => setAddDialog(prev => ({ ...prev, name })),
      setDescription: (description: string) => setAddDialog(prev => ({ ...prev, description })),
    },
    editDialog: {
      ...editDialog,
      setName: (name: string) => setEditDialog(prev => ({ ...prev, name })),
      setDescription: (description: string) => setEditDialog(prev => ({ ...prev, description })),
    },
    deleteDialog,

    // Dialog actions
    openAddDialog,
    closeAddDialog,
    openEditDialog,
    closeEditDialog,
    openDeleteDialog,
    closeDeleteDialog,

    // API actions
    handleAddProject,
    handleEditProject,
    handleDeleteProject,
  };
}