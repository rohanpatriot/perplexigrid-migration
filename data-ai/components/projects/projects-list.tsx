"use client";

import { Plus } from "lucide-react";
import { ProjectCard } from "./project-card";
import { ProjectCardSkeleton } from "./project-card-skeleton";
import {
  Empty,
  EmptyContent,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from "@/components/ui/empty";

interface Project {
  id: string;
  name: string;
  description?: string;
  sourcesCount: number;
  widgetsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

interface ProjectsListProps {
  projects: Project[];
  isLoading: boolean;
  onProjectClick: (projectId: string) => void;
  onEditProject: (project: Project) => void;
  onDeleteProject: (project: Project) => void;
}

export function ProjectsList({
  projects,
  isLoading,
  onProjectClick,
  onEditProject,
  onDeleteProject,
}: ProjectsListProps) {
  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <ProjectCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (projects.length === 0) {
    return (
      <Empty>
        <EmptyContent>
          <EmptyMedia variant="icon">
            <Plus className="h-6 w-6" />
          </EmptyMedia>
          <EmptyTitle>No projects yet</EmptyTitle>
          <EmptyDescription>
            Create your first project to get started.
          </EmptyDescription>
        </EmptyContent>
      </Empty>
    );
  }

  return (
    <div className="space-y-4">
      {projects.map((project) => (
        <ProjectCard
          key={project.id}
          project={project}
          onClick={() => onProjectClick(project.id)}
          onEdit={() => onEditProject(project)}
          onDelete={() => onDeleteProject(project)}
        />
      ))}
    </div>
  );
}
