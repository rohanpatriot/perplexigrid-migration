'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ProjectsList } from '@/components/projects/projects-list';
import { AddProjectDialog } from '@/components/projects/add-project-dialog';
import { EditProjectDialog } from '@/components/projects/edit-project-dialog';
import { DeleteProjectDialog } from '@/components/projects/delete-project-dialog';
import { useProjects } from '@/hooks/use-projects';
import { useProjectDialogs } from '@/hooks/use-project-dialogs';
import { toast } from 'sonner';

export default function ProjectsPage() {
  const router = useRouter();
  const { projects, isLoading, refreshProjects } = useProjects();
  const {
    addDialog,
    editDialog,
    deleteDialog,
    openAddDialog,
    closeAddDialog,
    openEditDialog,
    closeEditDialog,
    openDeleteDialog,
    closeDeleteDialog,
    handleAddProject,
    handleEditProject,
    handleDeleteProject,
  } = useProjectDialogs({ onSuccess: refreshProjects });

  const handleProjectClick = (projectId: string) => {
    router.push(`/dashboard/${projectId}`);
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="flex flex-col space-y-6">
        {/* Header */}
        <div className="flex flex-col space-y-2 md:flex-row md:items-center md:justify-between md:space-y-0">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Projects</h1>
            <p className="text-muted-foreground">
              Select one of your projects here
            </p>
          </div>
          <Button onClick={openAddDialog} className="w-fit">
            <Plus className="mr-2 h-4 w-4" />
            <span className="hidden sm:inline">Add a new project</span>
            <span className="sm:hidden">Add</span>
          </Button>
        </div>

        {/* Projects List */}
        <ProjectsList
          projects={projects || []}
          isLoading={isLoading}
          onProjectClick={handleProjectClick}
          onEditProject={openEditDialog}
          onDeleteProject={openDeleteDialog}
        />

        {/* Dialogs */}
        <AddProjectDialog
          open={addDialog.open}
          name={addDialog.name}
          description={addDialog.description}
          onNameChange={addDialog.setName}
          onDescriptionChange={addDialog.setDescription}
          onClose={closeAddDialog}
          onConfirm={handleAddProject}
          isLoading={addDialog.isLoading}
        />

        {editDialog.project && (
          <EditProjectDialog
            open={editDialog.open}
            project={editDialog.project}
            name={editDialog.name}
            description={editDialog.description}
            onNameChange={editDialog.setName}
            onDescriptionChange={editDialog.setDescription}
            onClose={closeEditDialog}
            onConfirm={handleEditProject}
            isLoading={editDialog.isLoading}
          />
        )}

        <DeleteProjectDialog
          open={deleteDialog.open}
          project={deleteDialog.project}
          onClose={closeDeleteDialog}
          onConfirm={handleDeleteProject}
          isLoading={deleteDialog.isLoading}
        />
      </div>
    </div>
  );
}