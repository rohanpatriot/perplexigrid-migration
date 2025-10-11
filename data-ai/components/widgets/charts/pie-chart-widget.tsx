'use client';

import React, { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import { useTheme } from 'next-themes';
import { PieChartData } from '@/lib/widgets/types';

interface PieChartWidgetProps {
  data: PieChartData;
  id: string;
}

export default function PieChartWidget({ data, id }: PieChartWidgetProps) {
  const { theme } = useTheme();
  
  const option = useMemo(() => {
    const isDark = theme === 'dark';
    
    // Transform data for ECharts pie chart format
    const pieData = data.labels.map((label, index) => ({
      name: label,
      value: data.values[index],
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
        formatter: '{a} <br/>{b}: {c} ({d}%)',
      },
      legend: {
        orient: 'vertical',
        left: 'left',
        top: 'middle',
        textStyle: {
          color: isDark ? '#e4e4e7' : '#18181b',
        },
        formatter: (name: string) => {
          // Truncate long names
          return name.length > 15 ? name.substring(0, 12) + '...' : name;
        },
      },
      series: [
        {
          name: data.title,
          type: 'pie',
          radius: ['40%', '70%'],
          center: ['60%', '50%'],
          avoidLabelOverlap: false,
          itemStyle: {
            borderRadius: 4,
            borderColor: isDark ? '#18181b' : '#ffffff',
            borderWidth: 2,
          },
          label: {
            show: false,
            position: 'center',
          },
          emphasis: {
            label: {
              show: true,
              fontSize: 16,
              fontWeight: 'bold',
              color: isDark ? '#e4e4e7' : '#18181b',
            },
            itemStyle: {
              shadowBlur: 10,
              shadowOffsetX: 0,
              shadowColor: 'rgba(0, 0, 0, 0.5)',
            },
          },
          labelLine: {
            show: false,
          },
          data: pieData.map((item, index) => ({
            ...item,
            itemStyle: {
              color: getPieColor(index, isDark),
            },
          })),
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

// Helper function to get pie slice colors based on theme
function getPieColor(index: number, isDark: boolean): string {
  const lightColors = [
    '#3b82f6', // blue-500
    '#ef4444', // red-500
    '#10b981', // emerald-500
    '#f59e0b', // amber-500
    '#8b5cf6', // violet-500
    '#06b6d4', // cyan-500
    '#f97316', // orange-500
    '#84cc16', // lime-500
    '#ec4899', // pink-500
    '#6366f1', // indigo-500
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
    '#f472b6', // pink-400
    '#818cf8', // indigo-400
  ];
  
  const colors = isDark ? darkColors : lightColors;
  return colors[index % colors.length];
}