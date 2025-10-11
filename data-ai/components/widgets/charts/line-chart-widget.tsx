'use client';

import React, { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import { useTheme } from 'next-themes';
import { LineChartData } from '@/lib/widgets/types';

interface LineChartWidgetProps {
  data: LineChartData;
  id: string;
}

export default function LineChartWidget({ data, id }: LineChartWidgetProps) {
  const { theme } = useTheme();
  
  const option = useMemo(() => {
    const isDark = theme === 'dark';
    
    return {
      backgroundColor: 'transparent',
      textStyle: {
        color: isDark ? '#e4e4e7' : '#18181b',
        fontFamily: 'Inter, system-ui, sans-serif',
      },
      tooltip: {
        trigger: 'axis',
        backgroundColor: isDark ? '#27272a' : '#ffffff',
        borderColor: isDark ? '#3f3f46' : '#e4e4e7',
        textStyle: {
          color: isDark ? '#e4e4e7' : '#18181b',
        },
        axisPointer: {
          type: 'cross',
          crossStyle: {
            color: isDark ? '#71717a' : '#a1a1aa',
          },
        },
      },
      legend: {
        data: data.series.map(s => s.name),
        textStyle: {
          color: isDark ? '#e4e4e7' : '#18181b',
        },
        top: 10,
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        top: '15%',
        containLabel: true,
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: data.xAxis,
        axisLine: {
          lineStyle: {
            color: isDark ? '#3f3f46' : '#e4e4e7',
          },
        },
        axisLabel: {
          color: isDark ? '#a1a1aa' : '#71717a',
        },
        splitLine: {
          show: true,
          lineStyle: {
            color: isDark ? '#27272a' : '#f4f4f5',
            type: 'dashed',
          },
        },
      },
      yAxis: {
        type: 'value',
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
      series: data.series.map((series, index) => ({
        name: series.name,
        type: 'line',
        data: series.data,
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        lineStyle: {
          width: 2,
        },
        areaStyle: {
          opacity: 0.1,
        },
        emphasis: {
          focus: 'series',
        },
        // Use theme colors
        color: getSeriesColor(index, isDark),
      })),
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

// Helper function to get series colors based on theme
function getSeriesColor(index: number, isDark: boolean): string {
  const lightColors = [
    '#3b82f6', // blue-500
    '#ef4444', // red-500
    '#10b981', // emerald-500
    '#f59e0b', // amber-500
    '#8b5cf6', // violet-500
    '#06b6d4', // cyan-500
    '#f97316', // orange-500
    '#84cc16', // lime-500
  ];
  
  const darkColors = [
    '#60a5fa', // blue-400
    '#f87171', // red-400
    '#34d399', // emerald-400
    '#fbbf24', // amber-400
    '#a78bfa', // violet-400
    '#22d3ee', // cyan-400
    '#fb923c', // orange-400
    '#a3e635', // lime-400
  ];
  
  const colors = isDark ? darkColors : lightColors;
  return colors[index % colors.length];
}