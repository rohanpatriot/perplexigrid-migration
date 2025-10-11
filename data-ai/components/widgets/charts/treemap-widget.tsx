'use client';

import React, { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import { useTheme } from 'next-themes';
import { TreemapData } from '@/lib/widgets/types';

interface TreemapWidgetProps {
  data: TreemapData;
  id: string;
}

export default function TreemapWidget({ data, id }: TreemapWidgetProps) {
  const { theme } = useTheme();
  
  const option = useMemo(() => {
    const isDark = theme === 'dark';
    
    // Transform data for ECharts treemap format
    const treemapData = {
      name: data.title,
      value: data.value,
      children: data.children?.map((child, index) => ({
        name: child.name,
        value: child.value,
        itemStyle: {
          color: getTreemapColor(index, isDark),
        },
        children: child.children?.map((subChild, subIndex) => ({
          name: subChild.name,
          value: subChild.value,
          itemStyle: {
            color: getTreemapColor(index * 10 + subIndex, isDark),
          },
        })),
      })),
    };
    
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
          return `${params.name}<br/>Value: ${params.value}`;
        },
      },
      series: [
        {
          name: data.title,
          type: 'treemap',
          data: [treemapData],
          roam: false,
          nodeClick: false,
          breadcrumb: {
            show: false,
          },
          label: {
            show: true,
            formatter: '{b}',
            color: isDark ? '#ffffff' : '#000000',
            fontSize: 12,
          },
          upperLabel: {
            show: true,
            height: 30,
            color: isDark ? '#ffffff' : '#000000',
            fontSize: 14,
            fontWeight: 'bold',
          },
          itemStyle: {
            borderColor: isDark ? '#18181b' : '#ffffff',
            borderWidth: 2,
            gapWidth: 2,
          },
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowColor: 'rgba(0, 0, 0, 0.3)',
            },
          },
          levels: [
            {
              itemStyle: {
                borderWidth: 3,
                gapWidth: 3,
              },
            },
            {
              colorSaturation: [0.3, 0.6],
              itemStyle: {
                gapWidth: 1,
                borderColorSaturation: 0.7,
              },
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

// Helper function to get treemap colors
function getTreemapColor(index: number, isDark: boolean): string {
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