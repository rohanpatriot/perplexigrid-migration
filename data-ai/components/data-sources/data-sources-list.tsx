"use client";

import { Plus } from "lucide-react";
import { DataSourceCard } from "./data-source-card";
import { DataSourceCardSkeleton } from "./data-source-card-skeleton";
import {
  Empty,
  EmptyContent,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from "@/components/ui/empty";

interface DataSource {
  id: string;
  name: string;
  path: string;
  isLink: boolean;
  addedByAi: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface DataSourcesListProps {
  dataSources: DataSource[];
  isLoading: boolean;
  onEdit: (id: string, newName: string) => Promise<void>;
  onDelete: (dataSource: DataSource) => void;
}

export function DataSourcesList({
  dataSources,
  isLoading,
  onEdit,
  onDelete,
}: DataSourcesListProps) {
  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <DataSourceCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (dataSources.length === 0) {
    return (
      <Empty>
        <EmptyContent>
          <EmptyMedia variant="icon">
            <Plus className="h-6 w-6" />
          </EmptyMedia>
          <EmptyTitle>No data sources found</EmptyTitle>
          <EmptyDescription>
            Add your first data source to get started with your dashboard.
          </EmptyDescription>
        </EmptyContent>
      </Empty>
    );
  }

  return (
    <div className="space-y-4">
      {dataSources.map((dataSource) => (
        <DataSourceCard
          key={dataSource.id}
          dataSource={dataSource}
          onEdit={onEdit}
          onDelete={() => onDelete(dataSource)}
        />
      ))}
    </div>
  );
}
