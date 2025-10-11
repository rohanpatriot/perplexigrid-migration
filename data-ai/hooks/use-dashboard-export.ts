"use client";

import { useState, useCallback, useRef } from 'react';
import {
  exportDashboardAsPNG,
  exportDashboardAsPDF,
  exportWidgetAsPNG,
  ExportOptions,
  ExportProgress,
} from '@/lib/export/dashboard-export';

export interface UseDashboardExportOptions {
  projectName?: string;
  onExportStart?: () => void;
  onExportComplete?: (type: 'png' | 'pdf', filename: string) => void;
  onExportError?: (error: Error) => void;
}

export interface UseDashboardExportReturn {
  exportAsPNG: (element: HTMLElement, options?: ExportOptions) => Promise<void>;
  exportAsPDF: (element: HTMLElement, options?: ExportOptions) => Promise<void>;
  exportWidget: (element: HTMLElement, widgetTitle: string, options?: ExportOptions) => Promise<void>;
  isExporting: boolean;
  exportProgress: ExportProgress | null;
  exportError: string | null;
  clearError: () => void;
}

/**
 * Custom hook for dashboard export functionality
 */
export function useDashboardExport({
  projectName = 'dashboard',
  onExportStart,
  onExportComplete,
  onExportError,
}: UseDashboardExportOptions = {}): UseDashboardExportReturn {
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  
  const abortControllerRef = useRef<AbortController | null>(null);

  const handleExportStart = useCallback(() => {
    setIsExporting(true);
    setExportError(null);
    setExportProgress(null);
    onExportStart?.();
  }, [onExportStart]);

  const handleExportComplete = useCallback((type: 'png' | 'pdf', filename: string) => {
    setIsExporting(false);
    setExportProgress(null);
    onExportComplete?.(type, filename);
  }, [onExportComplete]);

  const handleExportError = useCallback((error: Error) => {
    setIsExporting(false);
    setExportProgress(null);
    setExportError(error.message);
    onExportError?.(error);
  }, [onExportError]);

  const exportAsPNG = useCallback(async (
    element: HTMLElement,
    options: ExportOptions = {}
  ) => {
    try {
      handleExportStart();
      
      const filename = `${projectName}-${new Date().toISOString().split('T')[0]}`;
      const exportOptions: ExportOptions = {
        title: projectName,
        includeTimestamp: true,
        includeBranding: true,
        quality: 2,
        ...options,
      };

      await exportDashboardAsPNG(
        element,
        filename,
        exportOptions,
        setExportProgress
      );

      handleExportComplete('png', `${filename}.png`);
    } catch (error) {
      handleExportError(error instanceof Error ? error : new Error('PNG export failed'));
    }
  }, [projectName, handleExportStart, handleExportComplete, handleExportError]);

  const exportAsPDF = useCallback(async (
    element: HTMLElement,
    options: ExportOptions = {}
  ) => {
    try {
      handleExportStart();
      
      const filename = `${projectName}-${new Date().toISOString().split('T')[0]}`;
      const exportOptions: ExportOptions = {
        title: projectName,
        subtitle: `Generated on ${new Date().toLocaleDateString()}`,
        includeTimestamp: true,
        includeBranding: true,
        quality: 1.5,
        format: 'a4',
        orientation: 'landscape',
        ...options,
      };

      await exportDashboardAsPDF(
        element,
        filename,
        exportOptions,
        setExportProgress
      );

      handleExportComplete('pdf', `${filename}.pdf`);
    } catch (error) {
      handleExportError(error instanceof Error ? error : new Error('PDF export failed'));
    }
  }, [projectName, handleExportStart, handleExportComplete, handleExportError]);

  const exportWidget = useCallback(async (
    element: HTMLElement,
    widgetTitle: string,
    options: ExportOptions = {}
  ) => {
    try {
      handleExportStart();
      
      const filename = `${projectName}-${widgetTitle.toLowerCase().replace(/\s+/g, '-')}-${new Date().toISOString().split('T')[0]}`;
      const exportOptions: ExportOptions = {
        title: widgetTitle,
        subtitle: `From ${projectName}`,
        includeTimestamp: true,
        includeBranding: true,
        quality: 3,
        ...options,
      };

      await exportWidgetAsPNG(element, widgetTitle, filename, exportOptions);

      handleExportComplete('png', `${filename}.png`);
    } catch (error) {
      handleExportError(error instanceof Error ? error : new Error('Widget export failed'));
    }
  }, [projectName, handleExportStart, handleExportComplete, handleExportError]);

  const clearError = useCallback(() => {
    setExportError(null);
  }, []);

  return {
    exportAsPNG,
    exportAsPDF,
    exportWidget,
    isExporting,
    exportProgress,
    exportError,
    clearError,
  };
}

export type { UseDashboardExportOptions, UseDashboardExportReturn };