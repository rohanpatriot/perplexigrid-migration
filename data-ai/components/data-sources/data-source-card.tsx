"use client";

import { useState } from "react";
import {
  Edit2,
  Trash2,
  Check,
  X,
  ExternalLink,
  FileText,
  Clock,
  Sparkles,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow } from "date-fns";

interface DataSource {
  id: string;
  name: string;
  path: string;
  isLink: boolean;
  addedByAi: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface DataSourceCardProps {
  dataSource: DataSource;
  onEdit: (id: string, newName: string) => Promise<void>;
  onDelete: () => void;
}

export function DataSourceCard({
  dataSource,
  onEdit,
  onDelete,
}: DataSourceCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(dataSource.name);
  const [isLoading, setIsLoading] = useState(false);

  const handleSaveEdit = async () => {
    if (!editName.trim() || editName === dataSource.name) {
      setIsEditing(false);
      return;
    }

    try {
      setIsLoading(true);
      await onEdit(dataSource.id, editName.trim());
      setIsEditing(false);
    } catch (error) {
      console.error("Failed to update data source name:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelEdit = () => {
    setEditName(dataSource.name);
    setIsEditing(false);
  };

  const handleSourceClick = () => {
    if (dataSource.isLink) {
      // Open URL in new tab
      let url = dataSource.path;
      if (!/^https?:\/\//i.test(url)) {
        url = `https://${url}`;
      }
      window.open(url, "_blank", "noopener,noreferrer");
    } else {
      // For files, trigger download
      const link = document.createElement("a");
      link.href = dataSource.path;
      link.download = dataSource.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const formatRelativeTime = (date: Date) => {
    return formatDistanceToNow(new Date(date), { addSuffix: true });
  };

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            {isEditing ? (
              <div className="flex items-center space-x-2">
                <Input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSaveEdit();
                    if (e.key === "Escape") handleCancelEdit();
                  }}
                  disabled={isLoading}
                  className="flex-1"
                />
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={handleSaveEdit}
                  disabled={isLoading}
                  className="h-8 w-8"
                >
                  <Check className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={handleCancelEdit}
                  disabled={isLoading}
                  className="h-8 w-8"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <button
                    onClick={handleSourceClick}
                    className="text-left font-medium text-primary hover:underline focus:outline-none focus:underline"
                  >
                    {dataSource.name}
                  </button>
                  {dataSource.isLink && (
                    <ExternalLink className="h-3 w-3 text-muted-foreground" />
                  )}
                </div>

                <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                  <div className="flex items-center space-x-1">
                    {dataSource.isLink ? (
                      <ExternalLink className="h-4 w-4" />
                    ) : (
                      <FileText className="h-4 w-4" />
                    )}
                    <span>{dataSource.isLink ? "Web" : "File"}</span>
                  </div>

                  <div className="flex items-center space-x-1">
                    <Clock className="h-4 w-4" />
                    <span>
                      Added {formatRelativeTime(dataSource.createdAt)}
                    </span>
                  </div>

                  {dataSource.addedByAi && (
                    <Badge variant="secondary" className="text-xs">
                      <Sparkles className="mr-1 h-3 w-3" />
                      Added by AI
                    </Badge>
                  )}
                </div>
              </div>
            )}
          </div>

          {!isEditing && (
            <div className="flex items-center space-x-1 ml-4">
              <Button
                size="icon"
                variant="ghost"
                onClick={() => setIsEditing(true)}
                className="h-8 w-8"
              >
                <Edit2 className="h-4 w-4" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                onClick={onDelete}
                className="h-8 w-8 text-destructive hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
