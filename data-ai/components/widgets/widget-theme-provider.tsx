'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { useTheme } from 'next-themes';

// Widget-specific theme configuration
export interface WidgetThemeConfig {
  // Chart colors
  chartColors: {
    primary: string[];
    secondary: string[];
    accent: string[];
  };
  // Background colors
  backgrounds: {
    card: string;
    surface: string;
    overlay: string;
  };
  // Text colors
  text: {
    primary: string;
    secondary: string;
    muted: string;
  };
  // Border and line colors
  borders: {
    default: string;
    muted: string;
    accent: string;
  };
  // Status colors
  status: {
    success: string;
    warning: string;
    error: string;
    info: string;
  };
}

// Light theme configuration
const lightTheme: WidgetThemeConfig = {
  chartColors: {
    primary: [
      '#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6',
      '#06b6d4', '#f97316', '#84cc16', '#ec4899', '#6366f1',
    ],
    secondary: [
      '#64748b', '#71717a', '#6b7280', '#78716c', '#737373',
      '#52525b', '#57534e', '#525252', '#404040', '#262626',
    ],
    accent: [
      '#1e40af', '#dc2626', '#059669', '#d97706', '#7c3aed',
      '#0891b2', '#ea580c', '#65a30d', '#db2777', '#4f46e5',
    ],
  },
  backgrounds: {
    card: '#ffffff',
    surface: '#f8fafc',
    overlay: 'rgba(255, 255, 255, 0.95)',
  },
  text: {
    primary: '#0f172a',
    secondary: '#475569',
    muted: '#64748b',
  },
  borders: {
    default: '#e2e8f0',
    muted: '#f1f5f9',
    accent: '#cbd5e1',
  },
  status: {
    success: '#10b981',
    warning: '#f59e0b',
    error: '#ef4444',
    info: '#3b82f6',
  },
};

// Dark theme configuration
const darkTheme: WidgetThemeConfig = {
  chartColors: {
    primary: [
      '#60a5fa', '#f87171', '#34d399', '#fbbf24', '#a78bfa',
      '#22d3ee', '#fb923c', '#a3e635', '#f472b6', '#818cf8',
    ],
    secondary: [
      '#94a3b8', '#a1a1aa', '#9ca3af', '#a8a29e', '#a3a3a3',
      '#a1a1aa', '#a8a29e', '#a3a3a3', '#737373', '#525252',
    ],
    accent: [
      '#93c5fd', '#fca5a5', '#6ee7b7', '#fcd34d', '#c4b5fd',
      '#67e8f9', '#fdba74', '#bef264', '#f9a8d4', '#a5b4fc',
    ],
  },
  backgrounds: {
    card: '#0f172a',
    surface: '#1e293b',
    overlay: 'rgba(15, 23, 42, 0.95)',
  },
  text: {
    primary: '#f1f5f9',
    secondary: '#cbd5e1',
    muted: '#94a3b8',
  },
  borders: {
    default: '#334155',
    muted: '#1e293b',
    accent: '#475569',
  },
  status: {
    success: '#34d399',
    warning: '#fbbf24',
    error: '#f87171',
    info: '#60a5fa',
  },
};

// Widget theme context
interface WidgetThemeContextType {
  theme: WidgetThemeConfig;
  isDark: boolean;
  toggleTheme: () => void;
  getChartColor: (index: number, palette?: 'primary' | 'secondary' | 'accent') => string;
  getStatusColor: (status: 'success' | 'warning' | 'error' | 'info') => string;
}

const WidgetThemeContext = createContext<WidgetThemeContextType | undefined>(undefined);

// Widget theme provider component
interface WidgetThemeProviderProps {
  children: React.ReactNode;
}

export function WidgetThemeProvider({ children }: WidgetThemeProviderProps) {
  const { theme: systemTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted ? systemTheme === 'dark' : false;
  const currentTheme = isDark ? darkTheme : lightTheme;

  const toggleTheme = () => {
    setTheme(isDark ? 'light' : 'dark');
  };

  const getChartColor = (index: number, palette: 'primary' | 'secondary' | 'accent' = 'primary'): string => {
    const colors = currentTheme.chartColors[palette];
    return colors[index % colors.length];
  };

  const getStatusColor = (status: 'success' | 'warning' | 'error' | 'info'): string => {
    return currentTheme.status[status];
  };

  const value: WidgetThemeContextType = {
    theme: currentTheme,
    isDark,
    toggleTheme,
    getChartColor,
    getStatusColor,
  };

  return (
    <WidgetThemeContext.Provider value={value}>
      {children}
    </WidgetThemeContext.Provider>
  );
}

// Hook to use widget theme
export function useWidgetTheme(): WidgetThemeContextType {
  const context = useContext(WidgetThemeContext);
  if (context === undefined) {
    throw new Error('useWidgetTheme must be used within a WidgetThemeProvider');
  }
  return context;
}

// Utility function to get theme-aware styles
export function getWidgetStyles(isDark: boolean) {
  const theme = isDark ? darkTheme : lightTheme;
  
  return {
    // ECharts theme configuration
    echarts: {
      backgroundColor: 'transparent',
      textStyle: {
        color: theme.text.primary,
        fontFamily: 'Inter, system-ui, sans-serif',
      },
      tooltip: {
        backgroundColor: theme.backgrounds.card,
        borderColor: theme.borders.default,
        textStyle: {
          color: theme.text.primary,
        },
      },
      grid: {
        borderColor: theme.borders.muted,
      },
      categoryAxis: {
        axisLine: {
          lineStyle: {
            color: theme.borders.default,
          },
        },
        axisLabel: {
          color: theme.text.muted,
        },
        splitLine: {
          lineStyle: {
            color: theme.borders.muted,
            type: 'dashed',
          },
        },
      },
      valueAxis: {
        axisLine: {
          lineStyle: {
            color: theme.borders.default,
          },
        },
        axisLabel: {
          color: theme.text.muted,
        },
        splitLine: {
          lineStyle: {
            color: theme.borders.muted,
            type: 'dashed',
          },
        },
      },
      legend: {
        textStyle: {
          color: theme.text.primary,
        },
      },
    },
    
    // CSS custom properties
    cssVars: {
      '--widget-bg-card': theme.backgrounds.card,
      '--widget-bg-surface': theme.backgrounds.surface,
      '--widget-bg-overlay': theme.backgrounds.overlay,
      '--widget-text-primary': theme.text.primary,
      '--widget-text-secondary': theme.text.secondary,
      '--widget-text-muted': theme.text.muted,
      '--widget-border-default': theme.borders.default,
      '--widget-border-muted': theme.borders.muted,
      '--widget-border-accent': theme.borders.accent,
      '--widget-status-success': theme.status.success,
      '--widget-status-warning': theme.status.warning,
      '--widget-status-error': theme.status.error,
      '--widget-status-info': theme.status.info,
    },
  };
}