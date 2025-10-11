'use client';

import React, { useMemo, useEffect } from 'react';
import ReactECharts from 'echarts-for-react';
import { useTheme } from 'next-themes';
import { WordCloudData } from '@/lib/widgets/types';

interface WordCloudWidgetProps {
  data: WordCloudData;
  id: string;
}

export default function WordCloudWidget({ data, id }: WordCloudWidgetProps) {
  const { theme } = useTheme();
  
  // Dynamically import wordcloud extension
  useEffect(() => {
    import('echarts-wordcloud').then(() => {
      // WordCloud extension is now loaded
    }).catch(error => {
      console.warn('Failed to load wordcloud extension:', error);
    });
  }, []);
  
  const option = useMemo(() => {
    const isDark = theme === 'dark';
    
    // Transform data for ECharts wordcloud format
    const wordCloudData = data.words.map((word, index) => ({
      name: word.text,
      value: word.value,
      textStyle: {
        color: getWordColor(index, isDark),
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
          return `${params.name}<br/>Value: ${params.value}`;
        },
      },
      series: [
        {
          type: 'wordCloud',
          gridSize: 8,
          sizeRange: [12, 60],
          rotationRange: [-45, 45],
          rotationStep: 45,
          shape: 'pentagon',
          width: '100%',
          height: '100%',
          drawOutOfBound: false,
          layoutAnimation: true,
          textStyle: {
            fontFamily: 'Inter, system-ui, sans-serif',
            fontWeight: 'normal',
          },
          emphasis: {
            textStyle: {
              shadowBlur: 10,
              shadowColor: isDark ? '#ffffff' : '#000000',
            },
          },
          data: wordCloudData,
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

// Helper function to get word colors
function getWordColor(index: number, isDark: boolean): string {
  const lightColors = [
    '#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6',
    '#06b6d4', '#f97316', '#84cc16', '#ec4899', '#6366f1',
    '#14b8a6', '#f43f5e', '#a855f7', '#0ea5e9', '#eab308',
  ];
  
  const darkColors = [
    '#60a5fa', '#f87171', '#34d399', '#fbbf24', '#a78bfa',
    '#22d3ee', '#fb923c', '#a3e635', '#f472b6', '#818cf8',
    '#2dd4bf', '#fb7185', '#c084fc', '#38bdf8', '#facc15',
  ];
  
  const colors = isDark ? darkColors : lightColors;
  return colors[index % colors.length];
}