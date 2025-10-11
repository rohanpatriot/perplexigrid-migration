'use client';

import React, { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import { useTheme } from 'next-themes';
import { GaugeData } from '@/lib/widgets/types';

interface GaugeWidgetProps {
  data: GaugeData;
  id: string;
}

export default function GaugeWidget({ data, id }: GaugeWidgetProps) {
  const { theme } = useTheme();
  
  const option = useMemo(() => {
    const isDark = theme === 'dark';
    const min = data.min ?? 0;
    const max = data.max ?? 100;
    const value = Math.max(min, Math.min(max, data.value));
    
    return {
      backgroundColor: 'transparent',
      textStyle: {
        color: isDark ? '#e4e4e7' : '#18181b',
        fontFamily: 'Inter, system-ui, sans-serif',
      },
      tooltip: {
        trigger: 'item',
        backgroundColor: isDark ? '#27272a' : '#ffffff',
        borderColor: isDark ? '#3f3f46' : '#e4e4e7',
        textStyle: {
          color: isDark ? '#e4e4e7' : '#18181b',
        },
        formatter: `${data.title}<br/>Value: ${value}`,
      },
      series: [
        {
          name: data.title,
          type: 'gauge',
          min,
          max,
          splitNumber: 5,
          radius: '80%',
          center: ['50%', '55%'],
          startAngle: 200,
          endAngle: -20,
          itemStyle: {
            color: isDark ? '#60a5fa' : '#3b82f6',
          },
          progress: {
            show: true,
            width: 8,
            itemStyle: {
              color: isDark ? '#60a5fa' : '#3b82f6',
            },
          },
          pointer: {
            show: true,
            length: '60%',
            width: 4,
            itemStyle: {
              color: isDark ? '#e4e4e7' : '#18181b',
            },
          },
          axisLine: {
            lineStyle: {
              width: 8,
              color: [
                [0.3, isDark ? '#ef4444' : '#dc2626'],
                [0.7, isDark ? '#f59e0b' : '#d97706'],
                [1, isDark ? '#10b981' : '#059669'],
              ],
            },
          },
          axisTick: {
            distance: -12,
            length: 8,
            lineStyle: {
              color: isDark ? '#71717a' : '#a1a1aa',
              width: 1,
            },
          },
          splitLine: {
            distance: -18,
            length: 12,
            lineStyle: {
              color: isDark ? '#71717a' : '#a1a1aa',
              width: 2,
            },
          },
          axisLabel: {
            color: isDark ? '#a1a1aa' : '#71717a',
            distance: -25,
            fontSize: 10,
          },
          detail: {
            valueAnimation: true,
            formatter: '{value}',
            color: isDark ? '#e4e4e7' : '#18181b',
            fontSize: 16,
            fontWeight: 'bold',
            offsetCenter: [0, '20%'],
          },
          data: [
            {
              value,
              name: data.title,
            },
          ],
        },
      ],
      animation: true,
      animationDuration: 1000,
      animationEasing: 'cubicOut',
    };
  }, [data, theme]);

  return (
    <div className="h-full w-full">
      <ReactECharts
        option={option}
        style={{ height: '100%', width: '100%' }}
        opts={{ renderer: 'canvas' }}
        notMerge={true}
        lazyUpdate={true}
      />
    </div>
  );
}