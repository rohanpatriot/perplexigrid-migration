"use client";

import React, { useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MoreHorizontal, Edit, Trash2, Link, Download } from 'lucide-react';
import { exportWidgetAsPNG } from '@/lib/export/dashboard-export';
import { cn } from '@/lib/utils';

interface WidgetWrapperProps {
  id: string;
  title: string;
  children: React.ReactNode;
  onEdit?: () => void;
  onDelete?: () => void;
  onReference?: (id: string) => void;
  onExport?: () => void;
  readonly?: boolean;
  className?: string;
}

export function WidgetWrapper({
  id,
  title,
  children,
  onEdit,
  onDelete,
  onReference,
  onExport,
  readonly = false,
  className,
}: WidgetWrapperProps) {
  const widgetRef = useRef<HTMLDivElement>(null);

  const handleReference = () => {
    if (onReference) {
      onReference(id);
    }
  };

  const handleExport = async () => {
    if (onExport) {
      onExport();
    } else if (widgetRef.current) {
      // Default export functionality
      try {
        await exportWidgetAsPNG(widgetRef.current, title);
      } catch (error) {
        console.error('Widget export failed:', error);
        // TODO: Show toast notification
      }
    }
  };

  const showActions = !readonly && (onEdit || onDelete || onReference || onExport);

  return (
    <Card ref={widgetRef} className={cn("widget-wrapper h-full flex flex-col", className)}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-4 py-3">
        <CardTitle className="text-sm font-medium truncate pr-2 widget-drag-handle cursor-move">
          {title}
        </CardTitle>
        
        {showActions && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0"
                aria-label={`Widget actions for ${title}`}
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              {onReference && (
                <>
                  <DropdownMenuItem onClick={handleReference}>
                    <Link className="mr-2 h-4 w-4" />
                    Reference in Chat
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                </>
              )}
              
              <DropdownMenuItem onClick={handleExport}>
                <Download className="mr-2 h-4 w-4" />
                Export Widget
              </DropdownMenuItem>
              
              {onEdit && (
                <DropdownMenuItem onClick={onEdit}>
                  <Edit className="mr-2 h-4 w-4" />
                  Edit Widget
                </DropdownMenuItem>
              )}
              
              {onDelete && (
                <>
                  {(onEdit || onExport) && <DropdownMenuSeparator />}
                  <DropdownMenuItem 
                    onClick={onDelete}
                    className="text-destructive focus:text-destructive"
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete Widget
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </CardHeader>
      
      <CardContent className="flex-1 p-4 pt-0 overflow-hidden">
        <div className="h-full w-full">
          {children}
        </div>
      </CardContent>
    </Card>
  );
}

export type { WidgetWrapperProps };