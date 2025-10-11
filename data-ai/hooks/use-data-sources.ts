"use client";

import { useState, useEffect, useCallback } from "react";

interface DataSource {
  id: string;
  name: string;
  path: string;
  isLink: boolean;
  addedByAi: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export function useDataSources(projectId?: string) {
  const [dataSources, setDataSources] = useState<DataSource[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDataSources = useCallback(async () => {
    if (!projectId) {
      setDataSources([]);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch(`/api/projects/${projectId}/datasources`);

      if (!response.ok) {
        throw new Error("Failed to fetch data sources");
      }

      const data = await response.json();
      setDataSources(data);
    } catch (err) {
      console.error("Failed to fetch data sources:", err);
      setError(
        err instanceof Error ? err.message : "Failed to fetch data sources"
      );
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);

  const refreshDataSources = useCallback(() => {
    return fetchDataSources();
  }, [fetchDataSources]);

  useEffect(() => {
    fetchDataSources();
  }, [fetchDataSources]);

  return {
    dataSources,
    isLoading,
    error,
    refreshDataSources,
    setDataSources,
  };
}
