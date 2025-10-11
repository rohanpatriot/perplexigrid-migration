"use client";

import { useState, useEffect, useCallback } from "react";

interface Project {
  id: string;
  name: string;
  description?: string;
  sourcesCount: number;
  widgetsCount: number;
  theme: string;
  createdAt: Date;
  updatedAt: Date;
}

export function useProject(projectId: string) {
  const [project, setProject] = useState<Project | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProject = useCallback(async () => {
    if (!projectId) {
      setProject(null);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch(`/api/projects/${projectId}`);

      if (!response.ok) {
        if (response.status === 404) {
          setProject(null);
          return;
        }
        throw new Error("Failed to fetch project");
      }

      const data = await response.json();
      setProject(data);
    } catch (err) {
      console.error("Failed to fetch project:", err);
      setError(err instanceof Error ? err.message : "Failed to fetch project");
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);

  const updateProject = useCallback(
    async (
      updates: Partial<Pick<Project, "name" | "description" | "theme">>
    ) => {
      if (!projectId) return;

      try {
        const response = await fetch(`/api/projects/${projectId}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(updates),
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error || "Failed to update project");
        }

        const updatedProject = await response.json();
        setProject(updatedProject);
        return updatedProject;
      } catch (error) {
        console.error("Failed to update project:", error);
        throw error;
      }
    },
    [projectId]
  );

  const refreshProject = useCallback(() => {
    return fetchProject();
  }, [fetchProject]);

  useEffect(() => {
    fetchProject();
  }, [fetchProject]);

  return {
    project,
    isLoading,
    error,
    updateProject,
    refreshProject,
  };
}
