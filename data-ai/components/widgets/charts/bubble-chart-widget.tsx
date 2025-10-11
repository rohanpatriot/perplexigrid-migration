'use client';

import React, { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import { useTheme } from 'next-themes';
import { BubbleChartData } from '@/lib/widgets/types';

interface BubbleChartWidgetProps {
  data: BubbleChartData;
  id: string;
}

export default function BubbleChartWidget({ data, id }: BubbleChartWidgetProps) {
  const { theme } = useTheme();
  
  const option = useMemo(() => {
    const isDark = theme === 'dark';
    
    // Transform data for ECharts bubble chart format
    const bubbleData = data.bubbles.map((bubble, index) => ({
      value: [bubble.x, bubble.y, bubble.r],
      itemStyle: {
        color: getBubbleColor(index, isDark),
        opacity: 0.7,
      },
    }));
    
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
        formatter: (params: any) => {
          const [x, y, r] = params.value;
          return `${data.title}<br/>X: ${x}<br/>Y: ${y}<br/>Size: ${r}`;
        },
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        top: '10%',
        containLabel: true,
      },
      xAxis: {
        type: 'value',
        scale: true,
        axisLine: {
          lineStyle: {
            color: isDark ? '#3f3f46' : '#e4e4e7',
          },
        },
        axisLabel: {
          color: isDark ? '#a1a1aa' : '#71717a',
        },
        splitLine: {
          lineStyle: {
            color: isDark ? '#27272a' : '#f4f4f5',
            type: 'dashed',
          },
        },
      },
      yAxis: {
        type: 'value',
        scale: true,
        axisLine: {
          lineStyle: {
            color: isDark ? '#3f3f46' : '#e4e4e7',
          },
        },
        axisLabel: {
          color: isDark ? '#a1a1aa' : '#71717a',
        },
        splitLine: {
          lineStyle: {
            color: isDark ? '#27272a' : '#f4f4f5',
            type: 'dashed',
          },
        },
      },
      series: [
        {
          name: data.title,
          type: 'scatter',
          data: bubbleData,
          symbolSize: (value: number[]) => {
            // Scale bubble size appropriately
            return Math.max(10, Math.min(50, value[2] * 2));
          },
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowColor: 'rgba(120, 36, 50, 0.5)',
              shadowOffsetY: 5,
              opacity: 1,
            },
          },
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

// Helper function to get bubble colors
function getBubbleColor(index: number, isDark: boolean): string {
  const lightColors = [
    '#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6',
    '#06b6d4', '#f97316', '#84cc16', '#ec4899', '#6366f1',
  ];
  
  const darkColors = [
    '#60a5fa', '#f87171', '#34d399', '#fbbf24', '#a78bfa',
    '#22d3ee', '#fb923c', '#a3e635', '#f472b6', '#818cf8',
  ];
  
  const colors = isDark ? darkColors : lightColors;
  return colors[index % colors.length];
}