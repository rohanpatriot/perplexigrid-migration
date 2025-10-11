'use client';

import React, { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import { useTheme } from 'next-themes';
import { BoxPlotData } from '@/lib/widgets/types';

interface BoxPlotWidgetProps {
  data: BoxPlotData;
  id: string;
}

export default function BoxPlotWidget({ data, id }: BoxPlotWidgetProps) {
  const { theme } = useTheme();
  
  const option = useMemo(() => {
    const isDark = theme === 'dark';
    
    // Calculate box plot statistics for each category
    const boxPlotData = data.categories.map((category, index) => {
      const values = data.values[index].sort((a, b) => a - b);
      const q1 = values[Math.floor(values.length * 0.25)];
      const median = values[Math.floor(values.length * 0.5)];
      const q3 = values[Math.floor(values.length * 0.75)];
      const min = values[0];
      const max = values[values.length - 1];
      
      return [min, q1, median, q3, max];
    });
    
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
          const [min, q1, median, q3, max] = params.value;
          return `${params.name}<br/>
            Min: ${min}<br/>
            Q1: ${q1}<br/>
            Median: ${median}<br/>
            Q3: ${q3}<br/>
            Max: ${max}`;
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
        type: 'category',
        data: data.categories,
        axisLine: {
          lineStyle: {
            color: isDark ? '#3f3f46' : '#e4e4e7',
          },
        },
        axisLabel: {
          color: isDark ? '#a1a1aa' : '#71717a',
        },
        splitLine: {
          show: false,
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
      series: [
        {
          name: data.title,
          type: 'boxplot',
          data: boxPlotData,
          itemStyle: {
            color: isDark ? '#60a5fa' : '#3b82f6',
            borderColor: isDark ? '#3b82f6' : '#1e40af',
          },
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowColor: 'rgba(0, 0, 0, 0.3)',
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