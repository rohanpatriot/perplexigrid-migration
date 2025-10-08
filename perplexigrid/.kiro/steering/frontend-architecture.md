---
inclusion: always
---

# Frontend Architecture Guidelines

## Component Structure

### React Component Hierarchy
```
App (Root)
├── ThemeProviderContext
│   ├── Light/Dark Theme Management
│   └── Material-UI Theme Provider
├── BrowserRouter
│   ├── Public Routes (Authentication)
│   └── Protected Routes (Dashboard/Projects)
└── Dashboard Components
    ├── DashboardGrid (Widget Container)
    ├── ChatSidePanel (AI Interface)
    ├── DataSourcesSidePanel (Data Management)
    └── Widget System (25+ Types)
```

### Widget Factory Pattern
```typescript
// Dynamic widget rendering system
export function WidgetFactory<K extends WidgetKey>(
  type: K,
  data: WidgetTypeMap[K],
  id: string,
  refresh?: () => void,
  onReference?: (widgetId: string) => void
): React.ReactElement {
  const WidgetComponent = widgetRegistry[type];
  return <WidgetComponent data={data} id={id} refresh={refresh} onReference={onReference} />;
}
```

## Material-UI Theme System

### Theme Configuration
- **Dual Mode Support**: Light and dark themes with system preference detection
- **Persistent Storage**: User preference saved in localStorage
- **Dynamic Switching**: Real-time theme updates without page reload
- **Component Overrides**: Custom styling for Cards, Buttons, TextFields

### Color Palette Standards
```typescript
// Light Theme
const palette = {
  primary: { main: "#A224F0" },    // Purple
  secondary: { main: "#6C757D" },  // Grey
  background: { default: "#FFFFFF" },
  text: { primary: "#212529" }
};

// Dark Theme
const darkPalette = {
  primary: { main: "#C266F5" },    // Light Purple
  background: { default: "#18181b" },
  text: { primary: "#FFFFFF" }
};
```

## ECharts Integration

### Widget Type System
Support for 25+ widget types with consistent theming:

**Basic Charts**: LineChart, BarChart, PieChart, AreaChart, PlotChart
**Advanced Charts**: Histogram, ScatterPlot, BoxPlot, HeatMap, WordCloud, BubbleChart, Treemap
**Metric Widgets**: KPI, StatsCard, Progress, Gauge
**Data Widgets**: Table, Text, SmallText, Image, Timeline, Map

### Chart Options Generation
```typescript
// Consistent theming across all chart types
const getLineChartOptions = (xAxis: string[], series: SeriesData[]) => ({
  theme: currentTheme === 'dark' ? 'dark' : 'light',
  responsive: true,
  xAxis: { data: xAxis },
  series: series.map(s => ({ ...s, type: 'line' }))
});
```

## React Grid Layout Implementation

### Responsive Breakpoints
```typescript
const breakpoints = { lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 };
const cols = { lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 };
```

### Widget Size Constraints
```typescript
const widgetSizeConstraints = {
  LineChart: { minW: 4, minH: 6, maxW: 12, maxH: 12 },
  PieChart: { minW: 4, minH: 6, maxW: 6, maxH: 12 },
  KPI: { minW: 2, minH: 3, maxW: 4, maxH: 4 }
};
```

### Layout Management Features
- **Automatic Gap Removal**: Compacts layouts to remove horizontal gaps
- **Position Persistence**: Saves widget positions to database
- **Drag Prevention**: Selective dragging with `.no-drag` class
- **Loading States**: Skeleton components during data fetching

## State Management Architecture

### Context-Based State
```typescript
// Theme Context
interface ThemeContextType {
  mode: "light" | "dark";
  setMode: (mode: AppThemeMode) => void;
  muiTheme: Theme;
}

// Widget Theme Context (Project-specific)
interface WidgetThemeContextType {
  projectTheme: string;
  customStyles: Record<string, any>;
}
```

### Custom Hooks Pattern
```typescript
// Data management hooks
const { widgets, loading, refresh } = useWidgets(projectId);
const { messages, handleSendMessage } = useMessages(projectId);
const { dataSources } = useDataSources(projectId);

// UI management hooks
const { edit, del } = useWidgetDialogs({ widgetId, refresh });
```

## Performance Optimization

### Code Splitting Strategy
```typescript
// Route-based splitting
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage'));

// Widget-based splitting
const widgetRegistry = {
  LineChart: lazy(() => import('./widgets/LineChartWidget')),
  BarChart: lazy(() => import('./widgets/BarChartWidget'))
};
```

### Rendering Optimizations
- **React.memo**: Memoization for expensive widget renders
- **useMemo/useCallback**: Prevent unnecessary re-computations
- **Virtual Scrolling**: Efficient handling of large datasets
- **Skeleton Loading**: Improved perceived performance

## Error Handling & Resilience

### Widget Error Boundaries
```typescript
class WidgetErrorBoundary extends React.Component {
  // Catches widget-specific errors
  // Displays fallback UI for failed widgets
  // Logs errors for debugging
}
```

### Validation System
- **Widget Data Validation**: Type checking for all widget schemas
- **Form Validation**: Input validation for user forms
- **API Response Validation**: Validate responses from external APIs

## Reference Files
- Widget Factory: #[[file:client/src/app/dashboard/components/widgets/WidgetFactory.tsx]]
- Theme System: #[[file:client/src/theme/ThemeContext.tsx]]
- Grid Layout: #[[file:client/src/app/dashboard/components/layout/DashboardGrid.tsx]]
- Widget Types: #[[file:client/src/app/dashboard/components/widgets/util/WidgetUtil.ts]]