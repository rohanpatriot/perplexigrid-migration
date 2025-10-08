---
inclusion: always
---

# Widget System Documentation

## Overview

PerplexiGrid's widget system is a comprehensive visualization framework supporting 21+ widget types with dynamic rendering, theming, and interactive grid layout. The system uses a factory pattern for type-safe widget creation and ECharts integration for advanced visualizations.

## Widget Factory Pattern

### Core Architecture
```typescript
// Dynamic widget rendering system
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

### Widget Registry System
```typescript
// Type-safe widget registration
export const widgetRegistry: {
  [K in WidgetKey]: React.ComponentType<{ 
    data: WidgetTypeMap[K]; 
    id: string;
    refresh: () => void;
    onReference: (id: string) => void;
  }>;
} = {
  LineChart: Widgets.LineChartWidget,
  PieChart: Widgets.PieChartWidget,
  BarChart: Widgets.BarChartWidget,
  Table: Widgets.TableWidget,
  KPI: Widgets.KPIWidget,
  // ... 16+ more widget types
};
```

### Widget Configuration Interface
```typescript
export interface WidgetConfig<K extends WidgetKey = WidgetKey> {
  id: string;           // Unique widget identifier
  name: string;         // Display name for widget
  type: K;              // Widget type (strongly typed)
  data: WidgetTypeMap[K]; // Type-specific data schema
  x?: number;           // Grid position X
  y?: number;           // Grid position Y
  w?: number;           // Grid width
  h?: number;           // Grid height
}
```

## Widget Type Categories

### Basic Chart Widgets

#### LineChart Widget
```typescript
interface LineChartData {
  title?: string;
  xAxis: string[];                    // X-axis labels
  series: {                          // Multiple data series support
    name: string;                    // Series name for legend
    data: number[];                  // Y-axis values
  }[];
}

// Usage example
const lineChartData: LineChartData = {
  title: "Sales Trends",
  xAxis: ["Jan", "Feb", "Mar", "Apr"],
  series: [
    { name: "Revenue", data: [1000, 1200, 1100, 1300] },
    { name: "Profit", data: [200, 300, 250, 400] }
  ]
};
```

#### BarChart Widget
```typescript
interface BarChartData {
  title: string;
  categories: string[];               // X-axis categories
  series: {                          // Multiple series for grouped bars
    name: string;
    data: number[];
  }[];
}

// Usage example
const barChartData: BarChartData = {
  title: "Quarterly Performance",
  categories: ["Q1", "Q2", "Q3", "Q4"],
  series: [
    { name: "Sales", data: [120, 200, 150, 80] },
    { name: "Marketing", data: [80, 120, 100, 60] }
  ]
};
```

#### PieChart Widget
```typescript
interface PieChartData {
  title: string;
  labels: string[];                  // Slice labels
  values: number[];                  // Corresponding values
}

// Usage example
const pieChartData: PieChartData = {
  title: "Market Share",
  labels: ["Product A", "Product B", "Product C"],
  values: [45, 30, 25]
};
```

#### AreaChart Widget
```typescript
interface AreaChartData {
  title: string;
  xAxis: string[];
  series: {
    name: string;
    data: number[];
  }[];
}
```

#### PlotChart Widget
```typescript
interface PlotChartData {
  title: string;
  x: number[];                       // X coordinates
  y: number[];                       // Y coordinates
}
```

### Advanced Chart Widgets

#### HeatMap Widget
```typescript
interface HeatMapData {
  title: string;
  xLabels: string[];                 // X-axis labels
  yLabels: string[];                 // Y-axis labels
  data: number[][];                  // 2D data matrix
}

// Usage example
const heatMapData: HeatMapData = {
  title: "Performance Matrix",
  xLabels: ["Mon", "Tue", "Wed", "Thu", "Fri"],
  yLabels: ["Team A", "Team B", "Team C"],
  data: [
    [20, 25, 30, 35, 40],
    [15, 20, 25, 30, 35],
    [10, 15, 20, 25, 30]
  ]
};
```

#### WordCloud Widget
```typescript
interface WordCloudData {
  title: string;
  words: {
    text: string;                    // Word text
    value: number;                   // Word frequency/importance
  }[];
}

// Implementation features
const wordCloudOptions = {
  series: [{
    type: 'wordCloud',
    shape: 'circle',
    sizeRange: [12, 60],            // Font size range
    rotationRange: [-90, 90],       // Rotation angles
    rotationStep: 45,               // Rotation increment
    gridSize: 8,                    // Spacing between words
    textStyle: {
      fontFamily: 'sans-serif',
      fontWeight: 'bold',
      color: function () {           // Dynamic color generation
        return 'rgb(' + [
          Math.round(Math.random() * 160),
          Math.round(Math.random() * 160),
          Math.round(Math.random() * 160)
        ].join(',') + ')';
      }
    }
  }]
};
```

#### BubbleChart Widget
```typescript
interface BubbleChartData {
  title: string;
  bubbles: {
    x: number;                       // X position
    y: number;                       // Y position
    r: number;                       // Bubble radius
  }[];
}
```

#### TreeMap Widget
```typescript
interface TreeMapData {
  title: string;
  value: number;
  children?: Array<{
    name: string;
    value: number;
    children?: Array<{
      name: string;
      value: number;
    }>;
  }>;
}
```

### Statistical Chart Widgets

#### Histogram Widget
```typescript
interface HistogramData {
  title: string;
  bins: number[];                    // Bin boundaries
  counts: number[];                  // Frequency counts
}
```

#### ScatterPlot Widget
```typescript
interface ScatterPlotData {
  title: string;
  points: {
    x: number;
    y: number;
  }[];
}
```

#### BoxPlot Widget
```typescript
interface BoxPlotData {
  title: string;
  categories: string[];              // Category names
  values: number[][];                // Statistical values [min, q1, median, q3, max]
}
```

### Metric Widgets

#### KPI Widget
```typescript
interface KPIData {
  title: string;
  value: number;                     // Primary metric value
  trend?: number;                    // Optional trend percentage
}

// Implementation with trend display
const KPIWidget: React.FC<KPIWidgetProps> = ({ data, id, refresh, onReference }) => {
  return (
    <WidgetBase widgetId={id} title={data.title} refresh={refresh} onReference={onReference}>
      <Box display="flex" flexDirection="column" alignItems="center" justifyContent="center" height="100%">
        <Typography variant="h4" gutterBottom>
          {data.value}
        </Typography>
        {data.trend !== undefined && (
          <Chip
            icon={data.trend >= 0 ? <TrendingUpIcon /> : <TrendingDownIcon />}
            label={`${Math.abs(data.trend)}%`}
            color={data.trend >= 0 ? 'success' : 'error'}
          />
        )}
      </Box>
    </WidgetBase>
  );
};
```

#### StatsCard Widget
```typescript
interface StatsCardData {
  title: string;
  value: number;
  icon?: string;                     // Optional icon identifier
}
```

#### Progress Widget
```typescript
interface ProgressData {
  title: string;
  value: number;                     // Progress percentage (0-100)
  label?: string;                    // Optional progress label
}
```

### Data Display Widgets

#### Table Widget
```typescript
interface TableData {
  title: string;
  columns: string[];                 // Column headers
  rows: Record<string, string | number | boolean | null>[]; // Row data
}

// Implementation with scrolling and styling
const TableWidget: React.FC<TableWidgetProps> = ({ data, id, refresh, onReference }) => {
  return (
    <WidgetBase widgetId={id} title={data.title} refresh={refresh} onReference={onReference}>
      <TableContainer
        component={Paper}
        elevation={0}
        sx={{
          overflowX: "auto",
          overflowY: "auto",
          maxHeight: "100%",
          maxWidth: "100%",
          scrollbarWidth: "thin",
          scrollbarColor: "rgba(0, 0, 0, 0.08) transparent",
          border: "1px solid rgba(0, 0, 0, 0.08)",
          borderRadius: 2,
        }}
      >
        <Table>
          <TableHead>
            <TableRow>
              {data.columns.map((column, index) => (
                <TableCell key={index} sx={{ fontWeight: 600 }}>
                  {column}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {data.rows.map((row, rowIndex) => (
              <TableRow key={rowIndex}>
                {data.columns.map((column, colIndex) => (
                  <TableCell key={colIndex}>
                    {String(row[column] ?? "")}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </WidgetBase>
  );
};
```

### Media and Content Widgets

#### Text Widget
```typescript
interface TextData {
  title: string;
  content: string;                   // Rich text content
}
```

#### SmallText Widget
```typescript
interface SmallTextData {
  title: string;
  content: string;                   // Compact text display
}
```

#### Image Widget
```typescript
interface ImageData {
  title: string;
  src: string;                       // Image URL
  alt?: string;                      // Alt text for accessibility
}
```

#### Timeline Widget
```typescript
interface TimelineData {
  title: string;
  events: {
    date: string;                    // Event date
    label: string;                   // Event description
  }[];
}

// Implementation with Material-UI Timeline
const TimelineWidget: React.FC<TimelineWidgetProps> = ({ data, id, refresh, onReference }) => {
  return (
    <WidgetBase widgetId={id} title={data.title} refresh={refresh} onReference={onReference}>
      <Box sx={{ ml: -2 }}>
        <Timeline position="left">
          {data.events.map((event, index) => (
            <TimelineItem key={index}>
              <TimelineSeparator>
                <TimelineDot />
                {index < data.events.length - 1 && <TimelineConnector />}
              </TimelineSeparator>
              <TimelineContent>
                <strong>{event.date}</strong>
                <div>{event.label}</div>
              </TimelineContent>
            </TimelineItem>
          ))}
        </Timeline>
      </Box>
    </WidgetBase>
  );
};
```

#### Map Widget
```typescript
interface MapData {
  title: string;
  geoData: object;                   // GeoJSON or map configuration
}
```

## Widget Size Constraints

### Grid Layout Constraints
```typescript
interface WidgetSizeConstraints {
  minW: number;                      // Minimum width in grid units
  minH: number;                      // Minimum height in grid units
  maxW?: number;                     // Maximum width (optional)
  maxH?: number;                     // Maximum height (optional)
}

const widgetSizeConstraints: Record<WidgetKey, WidgetSizeConstraints> = {
  LineChart: { minW: 4, minH: 6, maxW: 12, maxH: 12 },
  PieChart: { minW: 4, minH: 6, maxW: 6, maxH: 12 },
  KPI: { minW: 2, minH: 3, maxW: 4, maxH: 4 },
  Table: { minW: 4, minH: 6 },        // No max constraints for tables
  SmallText: { minW: 2, minH: 3 },    // Compact widgets
  // ... constraints for all widget types
};
```

### Responsive Breakpoints
```typescript
const breakpoints = { lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 };
const cols = { lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 };
```

## Widget Base Components

### WidgetBase Component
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

// Features provided by WidgetBase
const WidgetBase: React.FC<WidgetBaseProps> = ({ children, widgetId, title, refresh, onReference }) => {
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

### BaseChartWidget Component
```typescript
interface BaseChartWidgetProps {
  id: string;
  title?: string;
  refresh?: () => void;
  options: any;                      // ECharts options
  onReference?: (widgetId: string) => void;
}

// ECharts integration with theming
const BaseChartWidget: React.FC<BaseChartWidgetProps> = ({ id, title, options, refresh, onReference }) => {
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

## Drag-and-Drop Grid Layout System

### Grid Configuration
```typescript
const DashboardGrid: React.FC<DashboardGridProps> = ({ readonly = false, projectId, rowHeight = 40 }) => {
  const breakpoints = { lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 };
  const cols = { lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 };

  return (
    <ResponsiveReactGridLayout
      className="layout"
      layouts={layouts}
      breakpoints={breakpoints}
      cols={cols}
      rowHeight={rowHeight}
      onLayoutChange={handleLayoutChange}
      isDraggable={!readonly}          // Disable dragging in readonly mode
      isResizable={false}              // Resizing currently disabled
      compactType="vertical"           // Vertical compaction
      draggableCancel=".no-drag"       // Prevent dragging on certain elements
    >
      {generateWidgets()}
    </ResponsiveReactGridLayout>
  );
};
```

### Layout Management Features
- **Automatic Gap Removal**: Compacts layouts to remove horizontal gaps
- **Position Persistence**: Saves widget positions to database automatically
- **Responsive Design**: Adapts to different screen sizes with breakpoint-specific layouts
- **Drag Prevention**: Selective dragging with `.no-drag` class for interactive elements
- **Loading States**: Skeleton components during data fetching

### Layout Change Handling
```typescript
const handleLayoutChange = async (currentLayout: Layout[], allLayouts: Layouts) => {
  // Remove horizontal gaps for cleaner layout
  const compactedLayouts: Layouts = {};
  Object.keys(allLayouts).forEach((breakpoint) => {
    compactedLayouts[breakpoint] = removeHorizontalGaps(allLayouts[breakpoint]);
  });

  setLayouts(compactedLayouts);

  // Save position changes to database
  if (!readonly && projectId) {
    try {
      // Sort by visual position (y first, then x)
      const sortedLayout = [...currentLayout].sort((a, b) => {
        if (a.y !== b.y) return a.y - b.y;
        return a.x - b.x;
      });

      // Update widget positions based on sorted order
      const updatePromises = sortedLayout.map((layoutItem, index) =>
        API.widgets.update(layoutItem.i, { position: index })
      );

      await Promise.all(updatePromises);
      console.log("Widget positions saved successfully");
    } catch (error) {
      console.error("Failed to save widget positions:", error);
    }
  }
};
```

## Widget Theming and Customization

### Theme Integration
```typescript
// Widget theme context for project-specific styling
interface WidgetThemeContextType {
  projectTheme: string;
  customStyles: Record<string, any>;
}

// ECharts theme application
const applyThemeToChartOptions = (options: any, colors: any) => {
  return {
    ...options,
    color: colors.palette,           // Apply color palette
    backgroundColor: colors.background,
    textStyle: {
      color: colors.textColor
    },
    // ... additional theme properties
  };
};
```

### Responsive Design Features
- **Mobile Optimization**: Touch-friendly interactions and responsive layouts
- **Theme Switching**: Automatic adaptation to light/dark themes
- **Color Consistency**: Unified color palette across all widget types
- **Typography**: Consistent font sizing and hierarchy

## Widget Validation and Error Handling

### Data Validation
```typescript
const validateWidgetSchema = (widget: any): boolean => {
  const requiredFields = ['type', 'title'];
  
  // Check required fields
  for (const field of requiredFields) {
    if (!widget[field]) return false;
  }
  
  // Validate widget-specific schema
  const validator = widgetValidators[widget.type];
  return validator ? validator(widget) : false;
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
  // ... validators for all widget types
};
```

### Error Boundaries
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

## Performance Optimization

### Lazy Loading
```typescript
// Widget-based code splitting
const widgetRegistry = {
  LineChart: lazy(() => import('./widgets/LineChartWidget')),
  BarChart: lazy(() => import('./widgets/BarChartWidget')),
  // ... lazy load all widget types
};
```

### Memoization
```typescript
// Prevent unnecessary re-renders
const MemoizedWidget = React.memo(({ data, id, refresh, onReference }) => {
  return WidgetFactory(data.type, data.data, id, refresh, onReference);
}, (prevProps, nextProps) => {
  return prevProps.data === nextProps.data && 
         prevProps.id === nextProps.id;
});
```

### Virtual Scrolling
```typescript
// For large datasets in tables
const VirtualizedTable = ({ data }) => {
  const rowVirtualizer = useVirtual({
    size: data.rows.length,
    parentRef: containerRef,
    estimateSize: useCallback(() => 35, []),
  });

  return (
    <div ref={containerRef} style={{ height: '100%', overflow: 'auto' }}>
      {rowVirtualizer.virtualItems.map((virtualRow) => (
        <TableRow key={virtualRow.index}>
          {/* Render only visible rows */}
        </TableRow>
      ))}
    </div>
  );
};
```

## Reference Files
- Widget Factory: #[[file:client/src/app/dashboard/components/widgets/WidgetFactory.tsx]]
- Widget Utilities: #[[file:client/src/app/dashboard/components/widgets/util/WidgetUtil.ts]]
- Widget Index: #[[file:client/src/app/dashboard/components/widgets/index.ts]]
- Widget Base: #[[file:client/src/app/dashboard/components/widgets/WidgetBase.tsx]]
- Base Chart Widget: #[[file:client/src/app/dashboard/components/widgets/BaseChartWidget.tsx]]
- Dashboard Grid: #[[file:client/src/app/dashboard/components/layout/DashboardGrid.tsx]]
- Line Chart Widget: #[[file:client/src/app/dashboard/components/widgets/basic/LineChartWidget.tsx]]
- Table Widget: #[[file:client/src/app/dashboard/components/widgets/basic/TableWidget.tsx]]
- KPI Widget: #[[file:client/src/app/dashboard/components/widgets/metrics/KPIWidget.tsx]]
- HeatMap Widget: #[[file:client/src/app/dashboard/components/widgets/charts/advanced/HeatMapWidget.tsx]]
- WordCloud Widget: #[[file:client/src/app/dashboard/components/widgets/charts/advanced/WordCloudWidget.tsx]]
- Timeline Widget: #[[file:client/src/app/dashboard/components/widgets/media/TimelineWidget.tsx]]