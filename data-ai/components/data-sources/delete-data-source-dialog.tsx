"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Loader2 } from "lucide-react";

interface DataSource {
  id: string;
  name: string;
  path: string;
  isLink: boolean;
  addedByAi: boolean;
}

interface DeleteDataSourceDialogProps {
  open: boolean;
  dataSource: DataSource | null;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  isLoading?: boolean;
}

export function DeleteDataSourceDialog({
  open,
  dataSource,
  onClose,
  onConfirm,
  isLoading = false,
}: DeleteDataSourceDialogProps) {
  if (!dataSource) return null;

  return (
    <AlertDialog open={open} onOpenChange={onClose}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete Data Source</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to delete "{dataSource.name}"? This action
            cannot be undone.
            {dataSource.addedByAi && (
              <span className="block mt-2 text-sm">
                Note: This data source was added by AI and may be referenced in
                your dashboard.
              </span>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={isLoading}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Delete Data Source
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
