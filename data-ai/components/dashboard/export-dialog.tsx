"use client";

import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Download, FileImage, FileText, AlertCircle, CheckCircle2 } from 'lucide-react';
import { ExportOptions, ExportProgress } from '@/lib/export/dashboard-export';
import { cn } from '@/lib/utils';

interface ExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onExport: (type: 'png' | 'pdf', options: ExportOptions) => void;
  isExporting: boolean;
  exportProgress: ExportProgress | null;
  exportError: string | null;
  projectName?: string;
}

export function ExportDialog({
  open,
  onOpenChange,
  onExport,
  isExporting,
  exportProgress,
  exportError,
  projectName = 'Dashboard',
}: ExportDialogProps) {
  const [exportType, setExportType] = useState<'png' | 'pdf'>('png');
  const [options, setOptions] = useState<ExportOptions>({
    title: projectName,
    subtitle: '',
    includeTimestamp: true,
    includeBranding: true,
    quality: 2,
    format: 'a4',
    orientation: 'landscape',
  });

  const handleExport = () => {
    onExport(exportType, options);
  };

  const updateOption = <K extends keyof ExportOptions>(
    key: K,
    value: ExportOptions[K]
  ) => {
    setOptions(prev => ({ ...prev, [key]: value }));
  };

  const getProgressPercentage = () => {
    return exportProgress?.progress || 0;
  };

  const isComplete = exportProgress?.stage === 'complete';
  const hasError = !!exportError;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Download className="h-5 w-5" />
            Export Dashboard
          </DialogTitle>
          <DialogDescription>
            Export your dashboard as a high-quality image or PDF document.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Export Type Selection */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">Export Format</Label>
            <div className="grid grid-cols-2 gap-3">
              <Button
                variant={exportType === 'png' ? 'default' : 'outline'}
                onClick={() => setExportType('png')}
                className="justify-start"
                disabled={isExporting}
              >
                <FileImage className="h-4 w-4 mr-2" />
                PNG Image
              </Button>
              <Button
                variant={exportType === 'pdf' ? 'default' : 'outline'}
                onClick={() => setExportType('pdf')}
                className="justify-start"
                disabled={isExporting}
              >
                <FileText className="h-4 w-4 mr-2" />
                PDF Document
              </Button>
            </div>
          </div>

          {/* Export Options */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={options.title || ''}
                onChange={(e) => updateOption('title', e.target.value)}
                placeholder="Dashboard title"
                disabled={isExporting}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="subtitle">Subtitle (optional)</Label>
              <Input
                id="subtitle"
                value={options.subtitle || ''}
                onChange={(e) => updateOption('subtitle', e.target.value)}
                placeholder="Additional description"
                disabled={isExporting}
              />
            </div>

            {exportType === 'pdf' && (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Page Format</Label>
                  <Select
                    value={options.format}
                    onValueChange={(value: 'a4' | 'letter' | 'a3') => 
                      updateOption('format', value)
                    }
                    disabled={isExporting}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="a4">A4</SelectItem>
                      <SelectItem value="letter">Letter</SelectItem>
                      <SelectItem value="a3">A3</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Orientation</Label>
                  <Select
                    value={options.orientation}
                    onValueChange={(value: 'portrait' | 'landscape') => 
                      updateOption('orientation', value)
                    }
                    disabled={isExporting}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="landscape">Landscape</SelectItem>
                      <SelectItem value="portrait">Portrait</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label>Quality</Label>
              <Select
                value={options.quality?.toString()}
                onValueChange={(value) => updateOption('quality', parseInt(value))}
                disabled={isExporting}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Standard (1x)</SelectItem>
                  <SelectItem value="2">High (2x)</SelectItem>
                  <SelectItem value="3">Ultra (3x)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="timestamp"
                  checked={options.includeTimestamp}
                  onCheckedChange={(checked) => 
                    updateOption('includeTimestamp', !!checked)
                  }
                  disabled={isExporting}
                />
                <Label htmlFor="timestamp" className="text-sm">
                  Include timestamp
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="branding"
                  checked={options.includeBranding}
                  onCheckedChange={(checked) => 
                    updateOption('includeBranding', !!checked)
                  }
                  disabled={isExporting}
                />
                <Label htmlFor="branding" className="text-sm">
                  Include PerplexiGrid branding
                </Label>
              </div>
            </div>
          </div>

          {/* Progress Display */}
          {isExporting && exportProgress && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">
                  {exportProgress.message}
                </span>
                <span className="font-medium">
                  {Math.round(getProgressPercentage())}%
                </span>
              </div>
              <Progress value={getProgressPercentage()} className="h-2" />
            </div>
          )}

          {/* Success Message */}
          {isComplete && (
            <Alert className="border-green-200 bg-green-50">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800">
                Export completed successfully! Your file has been downloaded.
              </AlertDescription>
            </Alert>
          )}

          {/* Error Message */}
          {hasError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {exportError}
              </AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isExporting}
          >
            Cancel
          </Button>
          <Button
            onClick={handleExport}
            disabled={isExporting || !options.title}
            className={cn(
              isComplete && "bg-green-600 hover:bg-green-700"
            )}
          >
            {isExporting ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                Exporting...
              </>
            ) : isComplete ? (
              <>
                <CheckCircle2 className="h-4 w-4 mr-2" />
                Export Complete
              </>
            ) : (
              <>
                <Download className="h-4 w-4 mr-2" />
                Export {exportType.toUpperCase()}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export type { ExportDialogProps };