---
inclusion: always
---

# ECharts Integration and Theming Documentation

## Overview

PerplexiGrid integrates ECharts 5.6.0 through ReactECharts to provide powerful, interactive data visualizations. The system features a sophisticated theming architecture that seamlessly integrates with Material-UI themes and provides project-specific customization options.

## ECharts Integration Architecture

### ReactECharts Integration

The system uses `echarts-for-react` as the primary integration layer:

```typescript
import ReactECharts from 'echarts-for-react';
import 'echarts-wordcloud'; // Additional chart types

// Basic ECharts integration in BaseChartWidget
const BaseChartWidget: React.FC<BaseChartWidgetProps> = ({
  id,
  title,
  options,
  refresh,
  onReference,
}) => {
  const { colors, themePreset } = useWidgetTheme();
  const themedOptions = applyThemeToChartOptions(options, colors);
  const { mode } = useAppTheme();

  return (
    <WidgetBase widgetId={id} title={title} refresh={refresh} onReference={onReference}>
      <ReactECharts
        option={themedOptions}
        style={{ height: "100%", width: "100%" }}
        key={`chart-${id}-${themePreset}`}
        opts={{ renderer: "canvas" }}
        theme={mode === "dark" ? "dark" : undefined}
      />
    </WidgetBase>
  );
};
```

**Integration Features:**
- **Canvas Rendering**: Optimized performance with canvas renderer
- **Responsive Sizing**: Charts automatically adapt to container dimensions
- **Theme Integration**: Seamless integration with Material-UI themes
- **Key-based Re-rendering**: Efficient updates when themes change

### ECharts Configuration Patterns

#### Basic Chart Options

Standard chart configurations follow consistent patterns:

```typescript
// Line Chart Configuration
export const getLineChartOptions = (
  xAxis: string[],
  series: { name: string; data: number[] }[]
) => ({
  tooltip: { trigger: "axis" },
  legend: { data: series.map((s) => s.name), bottom: 0 },
  xAxis: { type: "category", data: xAxis },
  yAxis: { type: "value" },
  series: series.map((s) => ({
    name: s.name,
    type: "line",
    data: s.data,
    smooth: true,
  })),
});

// Bar Chart Configuration
export const getBarChartOptions = (
  categories: string[],
  series: { name: string; data: number[] }[]
) => ({
  tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
  legend: { data: series.map((s) => s.name) },
  xAxis: { type: "category", data: categories },
  yAxis: { type: "value" },
  series: series.map((s) => ({ name: s.name, type: "bar", data: s.data })),
});

// Pie Chart Configuration
export const getPieChartOptions = (labels: string[], values: number[]) => ({
  tooltip: { trigger: "item", formatter: "{b}: {c} ({d}%)" },
  series: [
    {
      type: "pie",
      radius: "65%",
      data: labels.map((label, index) => ({
        name: label,
        value: values[index],
      })),
      emphasis: {
        itemStyle: {
          shadowBlur: 10,
          shadowOffsetX: 0,
          shadowColor: "rgba(0, 0, 0, 0.5)",
        },
      },
    },
  ],
});
```

#### Advanced Chart Configurations

Complex visualizations require specialized configurations:

```typescript
// Heat Map Configuration
const getHeatMapOptions = (xLabels: string[], yLabels: string[], data: number[][]) => ({
  xAxis: {
    type: 'category',
    data: xLabels
  },
  yAxis: {
    type: 'category',
    data: yLabels
  },
  visualMap: {
    min: Math.min(...data.flat()),
    max: Math.max(...data.flat()),
    calculable: true
  },
  series: [{
    type: 'heatmap',
    data: data.flat().map((value, index) => [
      index % xLabels.length,
      Math.floor(index / xLabels.length),
      value
    ])
  }]
});

// Word Cloud Configuration (requires echarts-wordcloud plugin)
const getWordCloudOptions = (words: { text: string; value: number }[]) => ({
  series: [{
    type: 'wordCloud',
    shape: 'circle',
    left: 'center',
    top: 'center',
    width: '70%',
    height: '80%',
    sizeRange: [12, 60],
    rotationRange: [-90, 90],
    rotationStep: 45,
    gridSize: 8,
    drawOutOfBound: false,
    textStyle: {
      fontFamily: 'sans-serif',
      fontWeight: 'bold',
      color: function () {
        return 'rgb(' + [
          Math.round(Math.random() * 160),
          Math.round(Math.random() * 160),
          Math.round(Math.random() * 160)
        ].join(',') + ')';
      }
    },
    emphasis: {
      focus: 'self',
      textStyle: {
        shadowBlur: 10,
        shadowColor: '#333'
      }
    },
    data: words.map(item => ({
      name: item.text,
      value: item.value,
    }))
  }]
});
```

## Theming System Architecture

### Theme Hierarchy

The theming system operates on multiple levels:

```
Application Theme (Material-UI)
├── Light/Dark Mode
└── Widget Theme Context
    ├── Theme Presets (business, modern, legacy)
    ├── Color Palettes
    └── Chart-Specific Styling
```

### Widget Theme Presets

Three predefined theme presets provide different visual styles:

```typescript
export type WidgetThemePreset = 'business' | 'modern' | 'legacy';

export interface WidgetThemeColors {
  primary: string[];      // Color palette for chart series
  accent: string;         // Accent color for highlights
  background: string;     // Chart background color
  text: string;          // Text color for labels and legends
  grid: string;          // Grid line color
  axisLine: string;      // Axis line color
}

export const themePresets: Record<WidgetThemePreset, WidgetThemeColors> = {
  business: {
    primary: ['#5470c6', '#91cc75', '#fac858', '#ee6666', '#73c0de', '#3ba272', '#fc8452', '#9a60b4', '#ea7ccc'],
    accent: '#5470c6',
    background: 'transparent',
    text: '#333333',
    grid: '#f5f5f5',
    axisLine: '#cccccc'
  },
  
  modern: {
    primary: ['#80FFA5', '#00DDFF', '#A149FA', '#37A2FF', '#FF0087', '#FFBF00', '#0CC0DF', '#FF7C43', '#46AF78'],
    accent: '#00DDFF',
    background: 'transparent',
    text: '#333333',
    grid: '#f5f5f5',
    axisLine: '#cccccc'
  },
  
  legacy: {
    primary: ['#A224F0', '#6C757D', '#495057', '#d48265', '#91c7ae', '#749f83', '#ca8622', '#bda29a', '#6e7074'],
    accent: '#A224F0',
    background: 'transparent',
    text: '#212529',
    grid: '#E9ECEF',
    axisLine: '#6C757D'
  }
};
```

### Theme Context Implementation

The widget theme context manages project-specific theming:

```typescript
export interface WidgetThemeContextType {
  themePreset: WidgetThemePreset;
  colors: WidgetThemeColors;
  setThemePreset: (preset: WidgetThemePreset) => void;
}

export const WidgetThemeProvider: React.FC<WidgetThemeProviderProps> = ({
  children,
  initialThemePreset = "business",
  project,
}) => {
  const [themePreset, setInternalThemePreset] = useState<WidgetThemePreset>(
    (project?.theme as WidgetThemePreset) ||
    (localStorage.getItem("widgetThemePreset") as WidgetThemePreset) ||
    initialThemePreset
  );

  const setThemePreset = useCallback(
    async (preset: WidgetThemePreset) => {
      setInternalThemePreset(preset);
      localStorage.setItem("widgetThemePreset", preset);

      // Save theme to database if project is available
      if (project?.id) {
        try {
          await ProjectsAPI.updateTheme(project.id, preset);
        } catch (error) {
          console.error("Error saving theme to project:", error);
        }
      }
    },
    [project?.id]
  );

  const contextValue = useMemo(
    () => ({
      themePreset,
      colors: themePresets[themePreset],
      setThemePreset,
    }),
    [themePreset, setThemePreset]
  );

  return (
    <WidgetThemeContext.Provider value={contextValue}>
      {children}
    </WidgetThemeContext.Provider>
  );
};
```

### Theme Application System

The `applyThemeToChartOptions` function applies theme colors to ECharts configurations:

```typescript
export const applyThemeToChartOptions = (
  options: any, 
  colors: WidgetThemeColors
): any => {
  const themedOptions = JSON.parse(JSON.stringify(options));
  
  // Apply color palette
  themedOptions.color = colors.primary;
  
  // Style x-axis
  if (themedOptions.xAxis) {
    const styleAxis = (axis: any) => {
      axis.axisLine = axis.axisLine || {};
      axis.axisLine.lineStyle = axis.axisLine.lineStyle || {};
      axis.axisLine.lineStyle.color = colors.axisLine;
      
      axis.axisLabel = axis.axisLabel || {};
      axis.axisLabel.color = colors.text;
      
      axis.splitLine = axis.splitLine || {};
      axis.splitLine.lineStyle = axis.splitLine.lineStyle || {};
      axis.splitLine.lineStyle.color = colors.grid;
    };

    if (Array.isArray(themedOptions.xAxis)) {
      themedOptions.xAxis.forEach(styleAxis);
    } else {
      styleAxis(themedOptions.xAxis);
    }
  }
  
  // Style y-axis (similar pattern)
  if (themedOptions.yAxis) {
    const styleAxis = (axis: any) => {
      axis.axisLine = axis.axisLine || {};
      axis.axisLine.lineStyle = axis.axisLine.lineStyle || {};
      axis.axisLine.lineStyle.color = colors.axisLine;
      
      axis.axisLabel = axis.axisLabel || {};
      axis.axisLabel.color = colors.text;
      
      axis.splitLine = axis.splitLine || {};
      axis.splitLine.lineStyle = axis.splitLine.lineStyle || {};
      axis.splitLine.lineStyle.color = colors.grid;
    };

    if (Array.isArray(themedOptions.yAxis)) {
      themedOptions.yAxis.forEach(styleAxis);
    } else {
      styleAxis(themedOptions.yAxis);
    }
  }
  
  // Style grid
  if (themedOptions.grid) {
    themedOptions.grid.borderColor = colors.grid;
  } else {
    themedOptions.grid = { borderColor: colors.grid };
  }
  
  // Style legend
  if (themedOptions.legend) {
    themedOptions.legend.textStyle = themedOptions.legend.textStyle || {};
    themedOptions.legend.textStyle.color = colors.text;
  }
  
  // Style tooltip
  if (themedOptions.tooltip) {
    themedOptions.tooltip.textStyle = themedOptions.tooltip.textStyle || {};
    themedOptions.tooltip.textStyle.color = colors.text;
    themedOptions.tooltip.backgroundColor = colors.background;
    themedOptions.tooltip.borderColor = colors.grid;
  }
  
  // Add background color to the chart
  themedOptions.backgroundColor = colors.background;
  
  return themedOptions;
};
```

## Material-UI Theme Integration

### App Theme Context

The application-level theme context manages light/dark mode:

```typescript
export type AppThemeMode = "light" | "dark";

interface ThemeContextType {
  mode: AppThemeMode;
  setMode: (mode: AppThemeMode) => void;
  muiTheme: Theme;
}

export const ThemeProviderContext: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const getSystemMode = () =>
    window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";

  const getInitialMode = (): AppThemeMode => {
    const stored = localStorage.getItem("appThemeMode") as AppThemeMode | null;
    if (stored === "light" || stored === "dark") return stored;
    return getSystemMode();
  };

  const [mode, setModeState] = useState<AppThemeMode>(getInitialMode());

  const setMode = (newMode: AppThemeMode) => {
    setModeState(newMode);
    localStorage.setItem("appThemeMode", newMode);
  };

  const muiTheme = useMemo(() => {
    return mode === "dark" ? darkTheme : theme;
  }, [mode]);

  return (
    <ThemeContext.Provider value={{ mode, setMode, muiTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};
```

### Dynamic Theme Integration

Widget themes dynamically adapt to the app theme mode:

```typescript
export const useWidgetTheme = () => {
  const context = useContext(WidgetThemeContext);
  const { mode } = useAppTheme();
  
  // Dynamically override text color based on app theme
  const dynamicColors = {
    ...context.colors,
    text: mode === 'dark' ? '#fff' : '#212529',
  };
  
  return { ...context, colors: dynamicColors };
};
```

## Chart Responsiveness and Mobile Optimization

### Responsive Design Patterns

Charts automatically adapt to container dimensions:

```typescript
// Responsive chart sizing
const BaseChartWidget: React.FC<BaseChartWidgetProps> = ({ id, title, options, refresh, onReference }) => {
  const chartRef = useRef<any>(null);

  // Force resize after mount to fix initial sizing issue
  useEffect(() => {
    const timer = setTimeout(() => {
      if (chartRef.current) {
        const chartInstance = chartRef.current.getEchartsInstance();
        if (chartInstance) {
          chartInstance.resize();
        }
      }
    }, 420); // Small delay to ensure container is fully rendered

    return () => clearTimeout(timer);
  }, []);

  return (
    <WidgetBase widgetId={id} title={title} refresh={refresh} onReference={onReference}>
      <ReactECharts
        ref={chartRef}
        option={themedOptions}
        style={{ height: "100%", width: "100%" }}
        key={`chart-${id}-${themePreset}`}
        opts={{ renderer: "canvas" }}
        theme={mode === "dark" ? "dark" : undefined}
      />
    </WidgetBase>
  );
};
```

### Mobile-Specific Optimizations

```typescript
// Mobile-responsive chart configurations
const getMobileOptimizedOptions = (baseOptions: any, isMobile: boolean) => {
  if (!isMobile) return baseOptions;

  return {
    ...baseOptions,
    legend: {
      ...baseOptions.legend,
      orient: 'horizontal',
      bottom: 0,
      textStyle: {
        fontSize: 10
      }
    },
    tooltip: {
      ...baseOptions.tooltip,
      trigger: 'axis',
      axisPointer: {
        type: 'cross'
      }
    },
    grid: {
      left: '10%',
      right: '10%',
      top: '15%',
      bottom: '15%'
    }
  };
};
```

### Breakpoint-Aware Styling

Charts adapt to different screen sizes using Material-UI breakpoints:

```typescript
import { useMediaQuery, useTheme } from '@mui/material';

const ResponsiveChartWidget: React.FC<ChartWidgetProps> = ({ data, id }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.down('md'));

  const getResponsiveOptions = () => {
    let options = getBaseChartOptions(data);
    
    if (isMobile) {
      options = {
        ...options,
        legend: { ...options.legend, orient: 'horizontal', bottom: 0 },
        grid: { left: '5%', right: '5%', top: '10%', bottom: '20%' }
      };
    } else if (isTablet) {
      options = {
        ...options,
        grid: { left: '8%', right: '8%', top: '12%', bottom: '15%' }
      };
    }
    
    return options;
  };

  return (
    <BaseChartWidget
      id={id}
      title={data.title}
      options={getResponsiveOptions()}
    />
  );
};
```

## Custom Chart Type Development

### Creating New Chart Types

To add a new chart type to the system:

1. **Define the data interface** in `WidgetTypeMap`:

```typescript
// Add to WidgetTypeMap interface
export interface WidgetTypeMap {
  // ... existing types
  CustomChart: {
    title: string;
    customData: any[];
    configuration: {
      option1: string;
      option2: number;
    };
  };
}
```

2. **Create the chart options function**:

```typescript
// Add to chartOptions.ts
export const getCustomChartOptions = (
  customData: any[],
  configuration: { option1: string; option2: number }
) => ({
  // ECharts configuration specific to your custom chart
  series: [{
    type: 'custom',
    data: customData,
    // ... custom configuration
  }]
});
```

3. **Implement the widget component**:

```typescript
// CustomChartWidget.tsx
import React from 'react';
import BaseChartWidget from '../BaseChartWidget';
import { getCustomChartOptions } from '../charts/chartOptions';

interface CustomChartWidgetProps {
  data: {
    title: string;
    customData: any[];
    configuration: {
      option1: string;
      option2: number;
    };
  };
  id: string;
  refresh: () => void;
  onReference?: (widgetId: string) => void;
}

const CustomChartWidget: React.FC<CustomChartWidgetProps> = ({
  data,
  id,
  refresh,
  onReference,
}) => {
  const options = getCustomChartOptions(data.customData, data.configuration);
  
  return (
    <BaseChartWidget
      id={id}
      title={data.title}
      options={options}
      refresh={refresh}
      onReference={onReference}
    />
  );
};

export default CustomChartWidget;
```

4. **Register the widget**:

```typescript
// Add to widgetRegistry in WidgetUtil.ts
export const widgetRegistry = {
  // ... existing widgets
  CustomChart: Widgets.CustomChartWidget,
};

// Add size constraints
const widgetSizeConstraints = {
  // ... existing constraints
  CustomChart: { minW: 4, minH: 6, maxW: 12, maxH: 12 },
};
```

5. **Export the component**:

```typescript
// Add to index.ts
export { default as CustomChartWidget } from './charts/CustomChartWidget';
```

### Advanced ECharts Features

#### Custom Rendering

For complex visualizations, use ECharts' custom rendering capabilities:

```typescript
const getCustomRenderOptions = (data: any[]) => ({
  series: [{
    type: 'custom',
    renderItem: (params: any, api: any) => {
      // Custom rendering logic
      const categoryIndex = api.value(0);
      const start = api.coord([api.value(1), categoryIndex]);
      const end = api.coord([api.value(2), categoryIndex]);
      
      return {
        type: 'rect',
        shape: {
          x: start[0],
          y: start[1] - 10,
          width: end[0] - start[0],
          height: 20
        },
        style: api.style()
      };
    },
    data: data
  }]
});
```

#### Animation Configuration

Add smooth animations to enhance user experience:

```typescript
const getAnimatedChartOptions = (baseOptions: any) => ({
  ...baseOptions,
  animation: true,
  animationDuration: 1000,
  animationEasing: 'cubicOut',
  animationDelay: (idx: number) => idx * 100,
  animationDurationUpdate: 500,
  animationEasingUpdate: 'cubicOut'
});
```

## Performance Optimization

### Chart Rendering Optimization

```typescript
// Optimize large datasets
const optimizeDataForRendering = (data: any[], maxPoints: number = 1000) => {
  if (data.length <= maxPoints) return data;
  
  // Sample data points for better performance
  const step = Math.ceil(data.length / maxPoints);
  return data.filter((_, index) => index % step === 0);
};

// Use canvas renderer for better performance
const getPerformanceOptimizedOptions = (baseOptions: any) => ({
  ...baseOptions,
  animation: false, // Disable animations for large datasets
  progressive: 1000, // Progressive rendering
  progressiveThreshold: 3000,
});
```

### Memory Management

```typescript
// Cleanup chart instances
useEffect(() => {
  return () => {
    if (chartRef.current) {
      const chartInstance = chartRef.current.getEchartsInstance();
      if (chartInstance) {
        chartInstance.dispose();
      }
    }
  };
}, []);
```

## Accessibility Features

### Screen Reader Support

```typescript
const getAccessibleChartOptions = (baseOptions: any, data: any) => ({
  ...baseOptions,
  aria: {
    enabled: true,
    label: `Chart showing ${data.title}`,
    description: `Interactive chart with ${data.series?.length || 1} data series`
  }
});
```

### Keyboard Navigation

```typescript
// Enable keyboard navigation
const keyboardNavigationOptions = {
  focusNodeAdjacency: true,
  focusNodeAdjacencyOn: 'mouseover',
  keyboardNavigation: {
    enabled: true
  }
};
```

## Reference Files

- **Chart Options**: #[[file:client/src/app/dashboard/components/widgets/charts/chartOptions.ts]]
- **Chart Theme Utilities**: #[[file:client/src/app/dashboard/components/widgets/util/chartThemeUtil.ts]]
- **Widget Theme Context**: #[[file:client/src/app/dashboard/store/WidgetThemeContext.tsx]]
- **App Theme Context**: #[[file:client/src/theme/ThemeContext.tsx]]
- **Base Chart Widget**: #[[file:client/src/app/dashboard/components/widgets/BaseChartWidget.tsx]]
- **HeatMap Widget**: #[[file:client/src/app/dashboard/components/widgets/charts/advanced/HeatMapWidget.tsx]]
- **WordCloud Widget**: #[[file:client/src/app/dashboard/components/widgets/charts/advanced/WordCloudWidget.tsx]]
- **Line Chart Widget**: #[[file:client/src/app/dashboard/components/widgets/basic/LineChartWidget.tsx]]
- **Widget Architecture**: #[[file:.kiro/steering/widget-architecture-documentation.md]]