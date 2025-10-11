"use client";

import React from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

interface WidgetSkeletonProps {
  className?: string;
  variant?: 'chart' | 'metric' | 'table' | 'text' | 'default';
}

export function WidgetSkeleton({ 
  className, 
  variant = 'default' 
}: WidgetSkeletonProps) {
  const renderSkeletonContent = () => {
    switch (variant) {
      case 'chart':
        return (
          <div className="space-y-4">
            {/* Chart legend */}
            <div className="flex gap-4">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-3 w-14" />
            </div>
            {/* Chart area */}
            <div className="relative h-32">
              <Skeleton className="absolute bottom-0 left-0 w-8 h-16" />
              <Skeleton className="absolute bottom-0 left-12 w-8 h-24" />
              <Skeleton className="absolute bottom-0 left-24 w-8 h-20" />
              <Skeleton className="absolute bottom-0 left-36 w-8 h-28" />
              <Skeleton className="absolute bottom-0 left-48 w-8 h-12" />
            </div>
            {/* X-axis labels */}
            <div className="flex justify-between">
              <Skeleton className="h-3 w-8" />
              <Skeleton className="h-3 w-8" />
              <Skeleton className="h-3 w-8" />
              <Skeleton className="h-3 w-8" />
              <Skeleton className="h-3 w-8" />
            </div>
          </div>
        );
      
      case 'metric':
        return (
          <div className="space-y-4">
            {/* Large metric value */}
            <Skeleton className="h-8 w-24 mx-auto" />
            {/* Trend indicator */}
            <div className="flex items-center justify-center gap-2">
              <Skeleton className="h-4 w-4" />
              <Skeleton className="h-4 w-12" />
            </div>
            {/* Additional info */}
            <Skeleton className="h-3 w-32 mx-auto" />
          </div>
        );
      
      case 'table':
        return (
          <div className="space-y-3">
            {/* Table header */}
            <div className="flex gap-4">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-18" />
            </div>
            {/* Table rows */}
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex gap-4">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-3 w-18" />
              </div>
            ))}
          </div>
        );
      
      case 'text':
        return (
          <div className="space-y-3">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        );
      
      default:
        return (
          <div className="space-y-4">
            <div className="space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
            <Skeleton className="h-24 w-full" />
            <div className="space-y-2">
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-5/6" />
            </div>
          </div>
        );
    }
  };

  return (
    <Card className={cn("widget-skeleton h-full", className)}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-8 w-8 rounded" />
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {renderSkeletonContent()}
      </CardContent>
    </Card>
  );
}

export type { WidgetSkeletonProps };