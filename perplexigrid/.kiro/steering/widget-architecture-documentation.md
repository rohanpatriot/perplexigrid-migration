---
inclusion: always
---

# Widget Architecture and Factory Pattern Documentation

## Overview

PerplexiGrid's widget system is built on a sophisticated factory pattern that provides type-safe, dynamic widget rendering with comprehensive size constraints and event handling. The architecture supports 21+ widget types with consistent interfaces and extensible design patterns.

## Widget Factory Pattern

### Core Factory Implementation

The widget factory provides type-safe dynamic rendering through TypeScript generics and a centralized registry system:

```typescript
// Dynamic widget rendering with full type safety
export function WidgetFactory<K extends WidgetKey>(
  type: K,
  data: WidgetTypeMap[K],
  id: string,
  refresh?: () => void,
  onReference?: (widgetId: string) => void,
  props?: Record<string, unknown>
): React.ReactElement {
  const WidgetComponent = widgetRegistry[type] as React.ComponentType<
    { data: WidgetTypeMap[K] } & typeof props
  >;
  return <WidgetComponent data={data} id={id} refresh={refresh} onReference={onReference} {...props} />;
}
```

**Key Features:**
- **Type Safety**: Full TypeScript support with generic constraints
- **Dynamic Rendering**: Runtime widget type resolution
- **Consistent Interface**: Standardized props across all widget types
- **Extensibility**: Easy addition of new widget types

### WidgetTypeMap Interface

The `WidgetTypeMap` interface defines the complete type system for all supported widgets:

```typescript
export interface WidgetTypeMap {
  // Basic Chart Widgets
  LineChart: { xAxis: string[]; series: { name: string; data: number[] }[] };
  BarChart: { title: string; categories: string[]; series: { name: string; data: number[] }[] };
  PieChart: { title: string; labels: string[]; values: number[] };
  AreaChart: { title: string; xAxis: string[]; series: { name: string; data: number[] }[] };
  PlotChart: { title: string; x: number[]; y: number[] };
  
  // Statistical Chart Widgets
  Histogram: { title: string; bins: number[]; counts: number[] };
  ScatterPlot: { title: string; points: { x: number; y: number }[] };
  BoxPlot: { title: string; categories: string[]; values: number[][] };
  
  // Advanced Chart Widgets
  HeatMap: { title: string; xLabels: string[]; yLabels: string[]; data: number[][] };
  WordCloud: { title: string; words: { text: string; value: number }[] };
  BubbleChart: { title: string; bubbles: { x: number; y: number; r: number }[] };
  Treemap: { 
    title: string; 
    value: number; 
    children?: Array<{
      name: string; 
      value: number; 
      children?: Array<{ name: string; value: number }>;
    }>;
  };
  
  // Metric Widgets
  KPI: { title: string; value: number; trend?: number };
  StatsCard: { title: string; value: number; icon?: string };
  Progress: { title: string; value: number; label?: string };
  
  // Data Display Widgets
  Table: { 
    title: string; 
    columns: string[]; 
    rows: Record<string, string | number | boolean | null>[];
  };
  Text: { title: string; content: string };
  SmallText: { title: string; content: string };
  Image: { title: string; src: string; alt?: string };
  
  // Interactive Widgets
  Timeline: { title: string; events: { date: string; label: string }[] };
  Map: { title: string; geoData: object };
}
```

**Type Safety Benefits:**
- **Compile-time Validation**: TypeScript catches type mismatches during development
- **IntelliSense Support**: Full autocomplete and type hints in IDEs
- **Runtime Safety**: Prevents invalid data structures from reaching widgets
- **Refactoring Safety**: Type changes propagate throughout the codebase

### Widget Registration System

The widget registry maps widget types to their React components with full type safety:

```typescript
export const widgetRegistry: {
  [K in WidgetKey]: React.ComponentType<{ 
    data: WidgetTypeMap[K]; 
    id: string;
    refresh: () => void;
    onReference: (id: string) => void;
  }>;
} = {
  // Basic Charts
  LineChart: Widgets.LineChartWidget,
  BarChart: Widgets.BarChartWidget,
  PieChart: Widgets.PieChartWidget,
  AreaChart: Widgets.AreaChartWidget,
  PlotChart: Widgets.PlotChartWidget,
  
  // Statistical Charts
  Histogram: Widgets.HistogramWidget,
  ScatterPlot: Widgets.ScatterPlotWidget,
  BoxPlot: Widgets.BoxPlotWidget,
  
  // Advanced Charts
  HeatMap: Widgets.HeatMapWidget,
  WordCloud: Widgets.WordCloudWidget,
  BubbleChart: Widgets.BubbleChartWidget,
  Treemap: Widgets.TreemapWidget,
  
  // Metrics
  KPI: Widgets.KPIWidget,
  StatsCard: Widgets.StatsCardWidget,
  Progress: Widgets.ProgressWidget,
  
  // Data Display
  Table: Widgets.TableWidget,
  Text: Widgets.TextWidget,
  SmallText: Widgets.SmallTextWidget,
  Image: Widgets.ImageWidget,
  Timeline: Widgets.TimelineWidget,
  Map: Widgets.MapWidget,
};
```

**Registration Features:**
- **Centralized Management**: All widget components registered in one location
- **Type Enforcement**: Registry ensures component props match WidgetTypeMap
- **Lazy Loading Support**: Components can be dynamically imported
- **Hot Reloading**: Development-time component updates

## Widget Configuration Interface

### WidgetConfig Structure

The `WidgetConfig` interface defines the complete widget configuration:

```typescript
export interface WidgetConfig<K extends WidgetKey = WidgetKey> {
  id: string;           // Unique widget identifier (UUID)
  name: string;         // Display name for widget
  type: K;              // Widget type (strongly typed)
  data: WidgetTypeMap[K]; // Type-specific data schema
  x?: number;           // Grid position X coordinate
  y?: number;           // Grid position Y coordinate
  w?: number;           // Grid width in units
  h?: number;           // Grid height in units
}
```

**Configuration Features:**
- **Unique Identification**: UUID-based widget identification
- **Type-Safe Data**: Data property matches widget type requirements
- **Grid Integration**: Optional position and size properties
- **Extensible**: Additional properties can be added without breaking changes

### Widget Size Constraints System

Each widget type has defined size constraints for optimal display:

```typescript
interface WidgetSizeConstraints {
  minW: number;         // Minimum width in grid units
  minH: number;         // Minimum height in grid units
  maxW?: number;        // Maximum width (optional)
  maxH?: number;        // Maximum height (optional)
}

const widgetSizeConstraints: Record<WidgetKey, WidgetSizeConstraints> = {
  // Chart widgets need more space for readability
  LineChart: { minW: 4, minH: 6, maxW: 12, maxH: 12 },
  BarChart: { minW: 4, minH: 6, maxW: 12, maxH: 12 },
  PieChart: { minW: 4, minH: 6, maxW: 6, maxH: 12 },
  
  // Compact widgets for key metrics
  KPI: { minW: 2, minH: 3, maxW: 4, maxH: 4 },
  StatsCard: { minW: 2, minH: 6, maxW: 4, maxH: 10 },
  
  // Flexible text widgets
  Text: { minW: 4, minH: 6 },
  SmallText: { minW: 2, minH: 3 },
  
  // Data-heavy widgets
  Table: { minW: 4, minH: 6 },        // No max constraints for tables
  HeatMap: { minW: 4, minH: 6, maxW: 10, maxH: 10 },
  
  // Specialized widgets
  Timeline: { minW: 2, minH: 6, maxW: 6, maxH: 12 },
  Progress: { minW: 4, minH: 3, maxW: 12, maxH: 8 },
};

// Utility function for accessing constraints
export function getWidgetSizeConstraints<K extends WidgetKey>(
  type: K
): WidgetSizeConstraints {
  return widgetSizeConstraints[type];
}
```

**Constraint Benefits:**
- **Optimal Display**: Ensures widgets have adequate space for content
- **Responsive Design**: Constraints adapt to different screen sizes
- **User Experience**: Prevents widgets from becoming too small or large
- **Grid Efficiency**: Maximizes dashboard space utilization

## Widget Component Architecture

### Base Widget Component

All widgets extend the `WidgetBase` component for consistent functionality:

```typescript
interface WidgetBaseProps {
  children: React.ReactNode;         // Widget content
  widgetId: string;                  // Unique identifier
  onDelete?: () => void;             // Delete callback
  onReference?: (widgetId: string) => void; // Reference callback
  title?: string;                    // Widget title
  showMoreMenu?: boolean;            // Show context menu
  refresh?: () => void;              // Refresh callback
}

const WidgetBase: React.FC<WidgetBaseProps> = ({ 
  children, 
  widgetId, 
  title, 
  refresh, 
  onReference 
}) => {
  return (
    <Card sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
      {title && (
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="body1" fontWeight="bold">
            {title}
          </Typography>
          <IconButton onClick={handleMenuOpen}>
            <MoreVertIcon fontSize="small" />
          </IconButton>
        </Box>
      )}
      
      <Box flexGrow={1} minHeight={50} sx={{ width: "100%" }}>
        {children}
      </Box>
      
      {/* Context menu with actions */}
      <Menu open={Boolean(anchorEl)} onClose={handleClose}>
        <MenuItem onClick={handleDelete}>
          <DeleteIcon fontSize="small" />
          <Box ml={1}>Delete</Box>
        </MenuItem>
        <MenuItem onClick={() => onReference?.(widgetId)}>
          <RateReviewIcon fontSize="small" />
          <Box ml={1}>Reference in Chat</Box>
        </MenuItem>
        <MenuItem onClick={handleEdit}>
          <FormatPaintIcon fontSize="small" />
          <Box ml={1}>Edit</Box>
        </MenuItem>
        <MenuItem onClick={handleExport}>
          <ImageIcon fontSize="small" />
          <Box ml={1}>Export Widget to PNG</Box>
        </MenuItem>
      </Menu>
    </Card>
  );
};
```

**WidgetBase Features:**
- **Consistent UI**: Standardized header, menu, and layout
- **Context Actions**: Delete, edit, reference, and export functionality
- **Responsive Design**: Adapts to mobile and desktop interfaces
- **Accessibility**: Proper ARIA labels and keyboard navigation

### BaseChartWidget Component

Chart widgets use a specialized base component for ECharts integration:

```typescript
interface BaseChartWidgetProps {
  id: string;
  title?: string;
  refresh?: () => void;
  options: any;                      // ECharts options
  onReference?: (widgetId: string) => void;
}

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

**BaseChartWidget Features:**
- **ECharts Integration**: Seamless chart rendering with ReactECharts
- **Theme Support**: Automatic theme application and updates
- **Responsive Sizing**: Charts adapt to container dimensions
- **Performance Optimization**: Canvas rendering for better performance

## Widget Props and Event Handling

### Standard Widget Props Interface

All widgets implement a consistent props interface:

```typescript
interface StandardWidgetProps<T> {
  data: T;                           // Type-specific widget data
  id: string;                        // Unique widget identifier
  refresh?: () => void;              // Refresh callback
  onReference?: (widgetId: string) => void; // Reference callback
}

// Example implementation for LineChart
interface LineChartWidgetProps {
  data: {
    title?: string;
    xAxis: string[];
    series: { name: string; data: number[] }[];
  };
  id: string;
  refresh: () => void;
  onReference?: (widgetId: string) => void;
}
```

### Event Handling System

Widgets support various event types for user interaction:

```typescript
// Widget interaction events
interface WidgetEvents {
  onDelete: (widgetId: string) => void;        // Widget deletion
  onEdit: (widgetId: string, name: string) => void; // Widget editing
  onReference: (widgetId: string) => void;     // Chat reference
  onExport: (widgetId: string) => void;        // Export to PNG
  onRefresh: (widgetId: string) => void;       // Data refresh
}

// Event handling in widget components
const handleWidgetAction = (action: keyof WidgetEvents, widgetId: string) => {
  switch (action) {
    case 'onDelete':
      // Show confirmation dialog
      setDeleteDialog({ open: true, widgetId });
      break;
    case 'onReference':
      // Add widget to chat context
      setReferencedWidget({ id: widgetId });
      break;
    case 'onExport':
      // Export widget as PNG
      exportWidgetToPng(widgetElement, title);
      break;
    // ... other actions
  }
};
```

**Event Features:**
- **Consistent Interface**: All widgets support the same event types
- **Async Support**: Event handlers can be asynchronous
- **Error Handling**: Built-in error boundaries for event failures
- **User Feedback**: Loading states and success/error messages

## Widget Lifecycle Management

### Widget Creation Process

```typescript
// Widget creation workflow
const createWidget = async (type: WidgetKey, data: WidgetTypeMap[typeof type]) => {
  // 1. Validate widget data
  const isValid = validateWidgetSchema(type, data);
  if (!isValid) throw new Error('Invalid widget data');
  
  // 2. Generate unique ID
  const id = generateUUID();
  
  // 3. Create widget configuration
  const config: WidgetConfig = {
    id,
    name: data.title || `New ${type}`,
    type,
    data,
    // Position will be calculated by grid layout
  };
  
  // 4. Save to database
  await API.widgets.create(config);
  
  // 5. Update UI
  refreshWidgets();
};
```

### Widget Update Process

```typescript
// Widget update workflow
const updateWidget = async (widgetId: string, updates: Partial<WidgetConfig>) => {
  // 1. Validate updates
  if (updates.data) {
    const widget = await API.widgets.getById(widgetId);
    const isValid = validateWidgetSchema(widget.type, updates.data);
    if (!isValid) throw new Error('Invalid widget data');
  }
  
  // 2. Apply updates
  await API.widgets.update(widgetId, updates);
  
  // 3. Refresh UI
  refreshWidgets();
};
```

### Widget Deletion Process

```typescript
// Widget deletion workflow
const deleteWidget = async (widgetId: string) => {
  // 1. Show confirmation dialog
  const confirmed = await showConfirmationDialog('Delete widget?');
  if (!confirmed) return;
  
  // 2. Delete from database
  await API.widgets.delete(widgetId);
  
  // 3. Update project metadata
  await API.projects.decrementWidgetsCount(projectId);
  
  // 4. Refresh UI
  refreshWidgets();
};
```

## Widget Validation System

### Data Validation

Each widget type has specific validation rules:

```typescript
const validateWidgetSchema = (type: WidgetKey, data: any): boolean => {
  const validator = widgetValidators[type];
  return validator ? validator(data) : false;
};

// Type-specific validators
const widgetValidators = {
  LineChart: (data: any) => {
    return Array.isArray(data.xAxis) && 
           Array.isArray(data.series) &&
           data.series.every((s: any) => s.name && Array.isArray(s.data));
  },
  
  Table: (data: any) => {
    return Array.isArray(data.columns) && 
           Array.isArray(data.rows) &&
           data.rows.every((row: any) => typeof row === 'object');
  },
  
  KPI: (data: any) => {
    return typeof data.value === 'number' && 
           typeof data.title === 'string';
  },
  
  // ... validators for all widget types
};
```

### Runtime Type Checking

```typescript
// Runtime type validation for widget data
const validateWidgetData = <K extends WidgetKey>(
  type: K, 
  data: unknown
): data is WidgetTypeMap[K] => {
  try {
    const validator = widgetValidators[type];
    return validator(data);
  } catch (error) {
    console.error(`Widget validation failed for ${type}:`, error);
    return false;
  }
};
```

## Performance Optimization

### Widget Memoization

```typescript
// Prevent unnecessary re-renders
const MemoizedWidget = React.memo(({ data, id, refresh, onReference }) => {
  return WidgetFactory(data.type, data.data, id, refresh, onReference);
}, (prevProps, nextProps) => {
  return prevProps.data === nextProps.data && 
         prevProps.id === nextProps.id;
});
```

### Lazy Loading

```typescript
// Widget-based code splitting
const widgetRegistry = {
  LineChart: lazy(() => import('./widgets/LineChartWidget')),
  BarChart: lazy(() => import('./widgets/BarChartWidget')),
  // ... lazy load all widget types
};
```

## Error Handling

### Widget Error Boundaries

```typescript
class WidgetErrorBoundary extends React.Component {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error('Widget error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <WidgetBase title="Error">
          <Box display="flex" alignItems="center" justifyContent="center" height="100%">
            <Typography color="error">
              Widget failed to render
            </Typography>
          </Box>
        </WidgetBase>
      );
    }

    return this.props.children;
  }
}
```

## Reference Files

- **Widget Factory**: #[[file:client/src/app/dashboard/components/widgets/WidgetFactory.tsx]]
- **Widget Utilities**: #[[file:client/src/app/dashboard/components/widgets/util/WidgetUtil.ts]]
- **Widget Index**: #[[file:client/src/app/dashboard/components/widgets/index.ts]]
- **Widget Base**: #[[file:client/src/app/dashboard/components/widgets/WidgetBase.tsx]]
- **Base Chart Widget**: #[[file:client/src/app/dashboard/components/widgets/BaseChartWidget.tsx]]
- **Line Chart Widget**: #[[file:client/src/app/dashboard/components/widgets/basic/LineChartWidget.tsx]]
- **KPI Widget**: #[[file:client/src/app/dashboard/components/widgets/metrics/KPIWidget.tsx]]
- **Table Widget**: #[[file:client/src/app/dashboard/components/widgets/basic/TableWidget.tsx]]
- **Dashboard Grid**: #[[file:client/src/app/dashboard/components/layout/DashboardGrid.tsx]]