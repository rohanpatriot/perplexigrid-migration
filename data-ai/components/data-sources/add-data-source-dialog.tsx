"use client";

import { useRef, useState, useEffect } from "react";
import { Upload, Link as LinkIcon, FileText } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface AddDataSourceDialogProps {
  open: boolean;
  name: string;
  sourceType: "file" | "url";
  url: string;
  file: File | null;
  onNameChange: (value: string) => void;
  onSourceTypeChange: (type: "file" | "url") => void;
  onUrlChange: (value: string) => void;
  onFileChange: (file: File) => void;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  isLoading?: boolean;
  error?: string | null;
}

export function AddDataSourceDialog({
  open,
  name,
  sourceType,
  url,
  file,
  onNameChange,
  onSourceTypeChange,
  onUrlChange,
  onFileChange,
  onClose,
  onConfirm,
  isLoading = false,
  error,
}: AddDataSourceDialogProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  useEffect(() => {
    if (open && nameInputRef.current) {
      setTimeout(() => {
        nameInputRef.current?.focus();
        nameInputRef.current?.select();
      }, 100);
    }
  }, [open]);

  const validateUrl = (url: string): boolean => {
    try {
      let urlToValidate = url;
      if (!url.match(/^https?:\/\//i)) {
        urlToValidate = `https://${url}`;
      }

      const parsedUrl = new URL(urlToValidate);
      if (!parsedUrl.hostname.includes(".")) {
        throw new Error("Invalid hostname");
      }

      setUrlError(null);
      return true;
    } catch (e) {
      setUrlError("Please enter a valid URL");
      return false;
    }
  };

  const validateFileType = (file: File): boolean => {
    const fileExtension = file.name.split(".").pop()?.toLowerCase();
    if (fileExtension !== "csv") {
      setFileError("Only CSV files are allowed");
      return false;
    }
    setFileError(null);
    return true;
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile && validateFileType(droppedFile)) {
      onFileChange(droppedFile);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile && validateFileType(selectedFile)) {
      onFileChange(selectedFile);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) return;

    if (sourceType === "url" && !validateUrl(url)) {
      return;
    }

    if (sourceType === "file" && (!file || fileError)) {
      return;
    }

    await onConfirm();
  };

  const isFormValid = () => {
    if (!name.trim()) return false;
    if (sourceType === "file") return file && !fileError;
    if (sourceType === "url") return url.trim() && !urlError;
    return false;
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Add Data Source</DialogTitle>
            <DialogDescription>
              Add a new data source to your project. You can upload a CSV file
              or provide a URL.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            {/* Name field */}
            <div className="grid gap-2">
              <Label htmlFor="name">Name</Label>
              <Input
                ref={nameInputRef}
                id="name"
                value={name}
                onChange={(e) => onNameChange(e.target.value)}
                placeholder="Enter data source name"
                disabled={isLoading}
                required
              />
            </div>

            {/* Source type toggle */}
            <div className="grid gap-2">
              <Label>Source Type</Label>
              <ToggleGroup
                type="single"
                value={sourceType}
                onValueChange={(value) => {
                  if (value) {
                    onSourceTypeChange(value as "file" | "url");
                    setUrlError(null);
                    setFileError(null);
                  }
                }}
                className="justify-start"
              >
                <ToggleGroupItem
                  value="file"
                  className="flex items-center space-x-2"
                >
                  <FileText className="h-4 w-4" />
                  <span>File</span>
                </ToggleGroupItem>
                <ToggleGroupItem
                  value="url"
                  className="flex items-center space-x-2"
                >
                  <LinkIcon className="h-4 w-4" />
                  <span>URL</span>
                </ToggleGroupItem>
              </ToggleGroup>
            </div>

            {/* File upload */}
            {sourceType === "file" && (
              <div className="grid gap-2">
                <Label>File</Label>
                <Card
                  className={cn(
                    "border-2 border-dashed cursor-pointer transition-colors",
                    isDragOver && "border-primary bg-primary/5",
                    fileError && "border-destructive",
                    !fileError &&
                      !isDragOver &&
                      "border-muted-foreground/25 hover:border-primary/50"
                  )}
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                >
                  <CardContent className="flex flex-col items-center justify-center p-6 text-center">
                    <Upload className="h-10 w-10 text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground mb-1">
                      Drag & drop your CSV file here, or click to select
                    </p>
                    {file && (
                      <p className="text-xs text-muted-foreground">
                        Selected: {file.name} ({(file.size / 1024).toFixed(1)}{" "}
                        KB)
                      </p>
                    )}
                  </CardContent>
                </Card>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={handleFileSelect}
                />
                {fileError && (
                  <p className="text-sm text-destructive">{fileError}</p>
                )}
              </div>
            )}

            {/* URL input */}
            {sourceType === "url" && (
              <div className="grid gap-2">
                <Label htmlFor="url">URL</Label>
                <Input
                  id="url"
                  value={url}
                  onChange={(e) => {
                    onUrlChange(e.target.value);
                    if (urlError) setUrlError(null);
                  }}
                  onBlur={() => {
                    if (url.trim()) validateUrl(url);
                  }}
                  placeholder="https://example.com/data.csv"
                  disabled={isLoading}
                />
                {urlError && (
                  <p className="text-sm text-destructive">{urlError}</p>
                )}
              </div>
            )}

            {/* General error */}
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={!isFormValid() || isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Add Data Source
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
