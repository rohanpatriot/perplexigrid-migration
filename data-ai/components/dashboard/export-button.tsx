"use client";

import React, { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Download, FileImage, FileText, Settings } from 'lucide-react';
import { ExportDialog } from './export-dialog';
import { useDashboardExport } from '@/hooks/use-dashboard-export';
import { ExportOptions } from '@/lib/export/dashboard-export';
import { cn } from '@/lib/utils';

interface ExportButtonProps {
  dashboardRef: React.RefObject<HTMLElement>;
  projectName?: string;
  className?: string;
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  showLabel?: boolean;
  onExportStart?: () => void;
  onExportComplete?: (type: 'png' | 'pdf', filename: string) => void;
  onExportError?: (error: Error) => void;
}

export function ExportButton({
  dashboardRef,
  projectName = 'Dashboard',
  className,
  variant = 'outline',
  size = 'default',
  showLabel = true,
  onExportStart,
  onExportComplete,
  onExportError,
}: ExportButtonProps) {
  const [showDialog, setShowDialog] = useState(false);
  
  const {
    exportAsPNG,
    exportAsPDF,
    isExporting,
    exportProgress,
    exportError,
    clearError,
  } = useDashboardExport({
    projectName,
    onExportStart,
    onExportComplete,
    onExportError,
  });

  const handleQuickExport = async (type: 'png' | 'pdf') => {
    if (!dashboardRef.current) {
      console.error('Dashboard element not found');
      return;
    }

    const defaultOptions: ExportOptions = {
      title: projectName,
      includeTimestamp: true,
      includeBranding: true,
      quality: type === 'png' ? 2 : 1.5,
    };

    if (type === 'png') {
      await exportAsPNG(dashboardRef.current, defaultOptions);
    } else {
      await exportAsPDF(dashboardRef.current, defaultOptions);
    }
  };

  const handleCustomExport = async (type: 'png' | 'pdf', options: ExportOptions) => {
    if (!dashboardRef.current) {
      console.error('Dashboard element not found');
      return;
    }

    if (type === 'png') {
      await exportAsPNG(dashboardRef.current, options);
    } else {
      await exportAsPDF(dashboardRef.current, options);
    }
  };

  const handleDialogClose = () => {
    setShowDialog(false);
    if (exportError) {
      clearError();
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant={variant}
            size={size}
            className={cn(className)}
            disabled={isExporting}
          >
            {isExporting ? (
              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {showLabel && size !== 'icon' && (
              <span className="ml-2">
                {isExporting ? 'Exporting...' : 'Export'}
              </span>
            )}
          </Button>
        </DropdownMenuTrigger>
        
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem
            onClick={() => handleQuickExport('png')}
            disabled={isExporting}
          >
            <FileImage className="mr-2 h-4 w-4" />
            Quick PNG Export
          </DropdownMenuItem>
          
          <DropdownMenuItem
            onClick={() => handleQuickExport('pdf')}
            disabled={isExporting}
          >
            <FileText className="mr-2 h-4 w-4" />
            Quick PDF Export
          </DropdownMenuItem>
          
          <DropdownMenuSeparator />
          
          <DropdownMenuItem
            onClick={() => setShowDialog(true)}
            disabled={isExporting}
          >
            <Settings className="mr-2 h-4 w-4" />
            Custom Export...
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ExportDialog
        open={showDialog}
        onOpenChange={handleDialogClose}
        onExport={handleCustomExport}
        isExporting={isExporting}
        exportProgress={exportProgress}
        exportError={exportError}
        projectName={projectName}
      />
    </>
  );
}

export type { ExportButtonProps };