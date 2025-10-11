'use client';

import React, { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import { useTheme } from 'next-themes';
import { HeatMapData } from '@/lib/widgets/types';

interface HeatMapWidgetProps {
  data: HeatMapData;
  id: string;
}

export default function HeatMapWidget({ data, id }: HeatMapWidgetProps) {
  const { theme } = useTheme();
  
  const option = useMemo(() => {
    const isDark = theme === 'dark';
    
    // Transform data for ECharts heatmap format
    const heatmapData: [number, number, number][] = [];
    data.data.forEach((row, yIndex) => {
      row.forEach((value, xIndex) => {
        heatmapData.push([xIndex, yIndex, value]);
      });
    });
    
    // Calculate min and max values for color scale
    const allValues = heatmapData.map(item => item[2]);
    const minValue = Math.min(...allValues);
    const maxValue = Math.max(...allValues);
    
    return {
      backgroundColor: 'transparent',
      textStyle: {
        color: isDark ? '#e4e4e7' : '#18181b',
        fontFamily: 'Inter, system-ui, sans-serif',
      },
      tooltip: {
        position: 'top',
        backgroundColor: isDark ? '#27272a' : '#ffffff',
        borderColor: isDark ? '#3f3f46' : '#e4e4e7',
        textStyle: {
          color: isDark ? '#e4e4e7' : '#18181b',
        },
        formatter: (params: any) => {
          const [x, y, value] = params.value;
          return `${data.xLabels[x]} - ${data.yLabels[y]}<br/>Value: ${value}`;
        },
      },
      grid: {
        height: '70%',
        top: '10%',
        left: '15%',
        right: '10%',
      },
      xAxis: {
        type: 'category',
        data: data.xLabels,
        splitArea: {
          show: true,
        },
        axisLabel: {
          color: isDark ? '#a1a1aa' : '#71717a',
          rotate: data.xLabels.some(label => label.length > 8) ? 45 : 0,
        },
        axisLine: {
          show: false,
        },
        axisTick: {
          show: false,
        },
      },
      yAxis: {
        type: 'category',
        data: data.yLabels,
        splitArea: {
          show: true,
        },
        axisLabel: {
          color: isDark ? '#a1a1aa' : '#71717a',
        },
        axisLine: {
          show: false,
        },
        axisTick: {
          show: false,
        },
      },
      visualMap: {
        min: minValue,
        max: maxValue,
        calculable: true,
        orient: 'horizontal',
        left: 'center',
        bottom: '5%',
        textStyle: {
          color: isDark ? '#e4e4e7' : '#18181b',
        },
        inRange: {
          color: isDark 
            ? ['#1e293b', '#3b82f6', '#60a5fa', '#93c5fd']
            : ['#dbeafe', '#3b82f6', '#1d4ed8', '#1e40af'],
        },
      },
      series: [
        {
          name: data.title,
          type: 'heatmap',
          data: heatmapData,
          label: {
            show: false,
          },
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowColor: 'rgba(0, 0, 0, 0.5)',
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