"use client";

import React from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface DashboardSkeletonProps {
  widgetCount?: number;
  showHeader?: boolean;
  showSidebar?: boolean;
  className?: string;
}

export function DashboardSkeleton({
  widgetCount = 6,
  showHeader = true,
  showSidebar = false,
  className,
}: DashboardSkeletonProps) {
  return (
    <div className={cn("dashboard-skeleton", className)}>
      {/* Header skeleton */}
      {showHeader && (
        <div className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="container flex h-14 items-center">
            <div className="flex items-center space-x-4">
              <Skeleton className="h-8 w-8 rounded" />
              <Skeleton className="h-6 w-32" />
            </div>
            <div className="ml-auto flex items-center space-x-4">
              <Skeleton className="h-8 w-20" />
              <Skeleton className="h-8 w-8 rounded-full" />
            </div>
          </div>
        </div>
      )}

      <div className="flex h-screen">
        {/* Sidebar skeleton */}
        {showSidebar && (
          <div className="w-64 border-r bg-muted/10 p-4">
            <div className="space-y-4">
              <Skeleton className="h-6 w-24" />
              <div className="space-y-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-8 w-full" />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Main content skeleton */}
        <div className="flex-1 p-6">
          {/* Dashboard header */}
          <div className="mb-6 space-y-2">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-96" />
          </div>

          {/* Widget grid skeleton */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: widgetCount }).map((_, i) => (
              <WidgetCardSkeleton key={i} variant={getRandomVariant(i)} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

interface WidgetCardSkeletonProps {
  variant?: 'chart' | 'metric' | 'table' | 'text';
  className?: string;
}

function WidgetCardSkeleton({ 
  variant = 'chart', 
  className 
}: WidgetCardSkeletonProps) {
  return (
    <Card className={cn("widget-card-skeleton h-64", className)}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-8 w-8 rounded" />
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {renderSkeletonByVariant(variant)}
      </CardContent>
    </Card>
  );
}

function renderSkeletonByVariant(variant: string) {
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
          {/* Chart bars */}
          <div className="flex items-end justify-between h-24 gap-2">
            <Skeleton className="w-6 h-16" />
            <Skeleton className="w-6 h-20" />
            <Skeleton className="w-6 h-12" />
            <Skeleton className="w-6 h-24" />
            <Skeleton className="w-6 h-8" />
            <Skeleton className="w-6 h-18" />
          </div>
          {/* X-axis labels */}
          <div className="flex justify-between">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-3 w-8" />
            ))}
          </div>
        </div>
      );
    
    case 'metric':
      return (
        <div className="space-y-4 text-center">
          {/* Large metric value */}
          <Skeleton className="h-12 w-24 mx-auto" />
          {/* Trend indicator */}
          <div className="flex items-center justify-center gap-2">
            <Skeleton className="h-4 w-4" />
            <Skeleton className="h-4 w-16" />
          </div>
          {/* Description */}
          <Skeleton className="h-3 w-32 mx-auto" />
        </div>
      );
    
    case 'table':
      return (
        <div className="space-y-3">
          {/* Table header */}
          <div className="flex gap-4 pb-2 border-b">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-16" />
          </div>
          {/* Table rows */}
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex gap-4">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-3 w-16" />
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
          <Skeleton className="h-4 w-5/6" />
        </div>
      );
    
    default:
      return (
        <div className="space-y-4">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      );
  }
}

function getRandomVariant(index: number): 'chart' | 'metric' | 'table' | 'text' {
  const variants: ('chart' | 'metric' | 'table' | 'text')[] = ['chart', 'metric', 'table', 'text'];
  return variants[index % variants.length];
}

export { WidgetCardSkeleton };
export type { DashboardSkeletonProps, WidgetCardSkeletonProps };