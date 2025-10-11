'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { KPIData } from '@/lib/widgets/types';

interface KPIWidgetProps {
  data: KPIData;
  id: string;
}

export default function KPIWidget({ data, id }: KPIWidgetProps) {
  const formatValue = (value: number): string => {
    if (Math.abs(value) >= 1e9) {
      return (value / 1e9).toFixed(1) + 'B';
    } else if (Math.abs(value) >= 1e6) {
      return (value / 1e6).toFixed(1) + 'M';
    } else if (Math.abs(value) >= 1e3) {
      return (value / 1e3).toFixed(1) + 'K';
    }
    return value.toLocaleString();
  };

  const getTrendIcon = (trend?: number) => {
    if (!trend) return <Minus className="h-3 w-3" />;
    if (trend > 0) return <TrendingUp className="h-3 w-3" />;
    if (trend < 0) return <TrendingDown className="h-3 w-3" />;
    return <Minus className="h-3 w-3" />;
  };

  const getTrendColor = (trend?: number) => {
    if (!trend) return 'secondary';
    if (trend > 0) return 'default'; // Green-ish
    if (trend < 0) return 'destructive'; // Red
    return 'secondary';
  };

  const getTrendText = (trend?: number) => {
    if (!trend) return 'No change';
    const absValue = Math.abs(trend);
    const sign = trend > 0 ? '+' : '';
    return `${sign}${absValue.toFixed(1)}%`;
  };

  return (
    <div className="h-full w-full p-2">
      <div className="h-full flex flex-col justify-center items-center text-center space-y-2">
        {/* Main KPI Value */}
        <div className="space-y-1">
          <div className="text-2xl font-bold tracking-tight">
            {formatValue(data.value)}
          </div>
          
          {/* Trend Indicator */}
          {data.trend !== undefined && (
            <Badge 
              variant={getTrendColor(data.trend)}
              className={cn(
                "text-xs font-medium flex items-center gap-1",
                data.trend > 0 && "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-400",
                data.trend < 0 && "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400",
                data.trend === 0 && "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400"
              )}
            >
              {getTrendIcon(data.trend)}
              {getTrendText(data.trend)}
            </Badge>
          )}
        </div>
      </div>
    </div>
  );
}