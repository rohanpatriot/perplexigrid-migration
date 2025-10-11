'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { 
  TrendingUp, 
  Users, 
  DollarSign, 
  ShoppingCart, 
  Activity,
  Target,
  BarChart3,
  PieChart,
  Calendar,
  Clock
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { StatsCardData } from '@/lib/widgets/types';

interface StatsCardWidgetProps {
  data: StatsCardData;
  id: string;
}

export default function StatsCardWidget({ data, id }: StatsCardWidgetProps) {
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

  const getIcon = (iconName?: string) => {
    const iconMap = {
      users: Users,
      dollar: DollarSign,
      cart: ShoppingCart,
      activity: Activity,
      target: Target,
      chart: BarChart3,
      pie: PieChart,
      calendar: Calendar,
      clock: Clock,
      trending: TrendingUp,
    };

    const IconComponent = iconName ? iconMap[iconName as keyof typeof iconMap] : Activity;
    return IconComponent || Activity;
  };

  const Icon = getIcon(data.icon);

  return (
    <div className="h-full w-full p-3">
      <div className="h-full flex flex-col justify-between">
        {/* Header with icon */}
        <div className="flex items-center justify-between mb-4">
          <div className="p-2 rounded-lg bg-primary/10">
            <Icon className="h-5 w-5 text-primary" />
          </div>
        </div>

        {/* Main content */}
        <div className="flex-1 flex flex-col justify-center">
          <div className="text-2xl font-bold tracking-tight mb-1">
            {formatValue(data.value)}
          </div>
          <div className="text-xs text-muted-foreground">
            {data.title}
          </div>
        </div>

        {/* Footer - could be used for additional info */}
        <div className="mt-4 pt-2 border-t border-border/50">
          <div className="text-xs text-muted-foreground">
            Updated now
          </div>
        </div>
      </div>
    </div>
  );
}