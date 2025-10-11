'use client';

import React from 'react';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { ProgressData } from '@/lib/widgets/types';

interface ProgressWidgetProps {
  data: ProgressData;
  id: string;
}

export default function ProgressWidget({ data, id }: ProgressWidgetProps) {
  // Ensure value is between 0 and 100
  const normalizedValue = Math.max(0, Math.min(100, data.value));
  
  const getProgressColor = (value: number) => {
    if (value >= 80) return 'bg-emerald-500';
    if (value >= 60) return 'bg-blue-500';
    if (value >= 40) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const getProgressLabel = (value: number) => {
    if (value >= 90) return 'Excellent';
    if (value >= 70) return 'Good';
    if (value >= 50) return 'Fair';
    if (value >= 30) return 'Poor';
    return 'Critical';
  };

  return (
    <div className="h-full w-full p-4">
      <div className="h-full flex flex-col justify-center space-y-4">
        {/* Progress value and label */}
        <div className="flex items-center justify-between">
          <div className="text-2xl font-bold">
            {normalizedValue.toFixed(1)}%
          </div>
          <div className="text-sm text-muted-foreground">
            {data.label || getProgressLabel(normalizedValue)}
          </div>
        </div>

        {/* Progress bar */}
        <div className="space-y-2">
          <Progress 
            value={normalizedValue} 
            className="h-3"
          />
          
          {/* Progress segments indicator */}
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>0%</span>
            <span>25%</span>
            <span>50%</span>
            <span>75%</span>
            <span>100%</span>
          </div>
        </div>

        {/* Additional info */}
        <div className="text-center">
          <div className="text-xs text-muted-foreground">
            Progress Status
          </div>
          <div className={cn(
            "text-sm font-medium mt-1",
            normalizedValue >= 70 ? "text-emerald-600 dark:text-emerald-400" :
            normalizedValue >= 40 ? "text-yellow-600 dark:text-yellow-400" :
            "text-red-600 dark:text-red-400"
          )}>
            {getProgressLabel(normalizedValue)}
          </div>
        </div>
      </div>
    </div>
  );
}