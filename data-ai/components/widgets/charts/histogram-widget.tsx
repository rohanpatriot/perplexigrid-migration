'use client';

import React, { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import { useTheme } from 'next-themes';
import { HistogramData } from '@/lib/widgets/types';

interface HistogramWidgetProps {
  data: HistogramData;
  id: string;
}

export default function HistogramWidget({ data, id }: HistogramWidgetProps) {
  const { theme } = useTheme();
  
  const option = useMemo(() => {
    const isDark = theme === 'dark';
    
    // Transform histogram data for ECharts bar chart
    const histogramData = data.bins.map((bin, index) => ({
      name: bin.toString(),
      value: data.counts[index],
    }));
    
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
        formatter: (params: any) => {
          const param = params[0];
          return `Bin: ${param.name}<br/>Count: ${param.value}`;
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
        data: data.bins.map(bin => bin.toString()),
        axisLine: {
          lineStyle: {
            color: isDark ? '#3f3f46' : '#e4e4e7',
          },
        },
        axisLabel: {
          color: isDark ? '#a1a1aa' : '#71717a',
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
          name: 'Frequency',
          type: 'bar',
          data: data.counts,
          itemStyle: {
            color: isDark ? '#60a5fa' : '#3b82f6',
            borderRadius: [2, 2, 0, 0],
          },
          barWidth: '80%',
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