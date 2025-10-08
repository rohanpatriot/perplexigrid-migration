---
inclusion: always
---

# Interactive Features and Grid Layout System Documentation

## Overview

PerplexiGrid's interactive dashboard system is built on React Grid Layout, providing drag-and-drop functionality, responsive design, and comprehensive export capabilities. The system supports real-time collaboration, widget management, and seamless user interactions across desktop and mobile devices.

## React Grid Layout Configuration

### Core Grid Layout Setup

The dashboard uses React Grid Layout with responsive breakpoints and automatic layout management:

```typescript
import { Responsive, WidthProvider, Layouts, Layout } from "react-grid-layout";
import "react-grid-layout/css/styles.css";
import "react-resizable/css/styles.css";

const ResponsiveReactGridLayout = WidthProvider(Responsive);

interface DashboardGridProps {
  readonly?: boolean;           // Disable interactions for shared dashboards
  projectId?: string;          // Project identifier for data persistence
  dashboardLoading?: boolean;  // Loading state management
  rowHeight?: number;          // Grid row height in pixels
  onLayoutChange?: (layout: Layout[], allLayouts: Layouts) => void;
}

const DashboardGrid: React.FC<DashboardGridProps> = ({
  readonly = false,
  dashboardLoading = false,
  projectId,
  rowHeight = 40,
  onLayoutChange = () => {},
}) => {
  // Responsive breakpoints configuration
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
      isDraggable={!readonly}      // Disable dragging in readonly mode
      isResizable={false}          // Resizing currently disabled
      compactType="vertical"       // Vertical compaction
      draggableCancel=".no-drag"   // Prevent dragging on certain elements
    >
      {generateWidgets()}
    </ResponsiveReactGridLayout>
  );
};
```

### Responsive Breakpoint System

The grid adapts to different screen sizes with optimized column layouts:

```typescript
// Breakpoint configuration
const breakpoints = { 
  lg: 1200,   // Large desktop (12 columns)
  md: 996,    // Medium desktop (10 columns)
  sm: 768,    // Tablet (6 columns)
  xs: 480,    // Mobile landscape (4 columns)
  xxs: 0      // Mobile portrait (2 columns)
};

const cols = { 
  lg: 12,     // Maximum flexibility on large screens
  md: 10,     // Balanced layout for medium screens
  sm: 6,      // Simplified layout for tablets
  xs: 4,      // Compact layout for mobile landscape
  xxs: 2      // Minimal layout for mobile portrait
};

// Dynamic layout generation for each breakpoint
const generateLayouts = (): Layouts => {
  const breakpointsList = Object.keys(cols) as Array<keyof typeof cols>;
  const layouts: Layouts = {};

  for (const breakpoint of breakpointsList) {
    const colCount = cols[breakpoint];
    layouts[breakpoint] = widgets.map((widget, i) => {
      const sizeConstraints = getWidgetSizeConstraints(widget.type);
      
      return {
        i: `${widget.id}`,
        x: widget.x || 0,
        y: widget.y || 0,
        w: Math.min(sizeConstraints?.minW || 2, colCount),
        h: sizeConstraints?.minH || 4,
      };
    });
  }

  return layouts;
};
```

### Widget Size Constraints Integration

Each widget type has specific size constraints that are enforced by the grid:

```typescript
interface WidgetSizeConstraints {
  minW: number;         // Minimum width in grid units
  minH: number;         // Minimum height in grid units
  maxW?: number;        // Maximum width (optional)
  maxH?: number;        // Maximum height (optional)
}

// Size constraints are applied during layout generation
const defaultLayout: Layout = {
  i: `${widget.id}`,
  x: widget.x || 0,
  y: widget.y || 0,
  w: sizeConstraints?.minW || 2,
  h: sizeConstraints?.minH || 4,
  // Future resizing support (currently disabled)
  // minW: sizeConstraints?.minW || 2,
  // maxW: sizeConstraints?.maxW || 6,
  // minH: sizeConstraints?.minH || 4,
  // maxH: sizeConstraints?.maxH || 8,
};
```

## Drag-and-Drop Functionality

### Drag Interaction System

The grid supports intuitive drag-and-drop with visual feedback and constraints:

```typescript
// Drag configuration
const dragConfig = {
  isDraggable: !readonly,           // Disable in readonly mode
  draggableCancel: ".no-drag",      // Prevent dragging on interactive elements
  compactType: "vertical",          // Automatic vertical compaction
  preventCollision: false,          // Allow overlapping during drag
  allowOverlap: false,             // Prevent final overlapping
};

// Elements that should not trigger dragging
const noDragElements = [
  ".no-drag",                      // Explicit no-drag class
  "button",                        // All buttons
  "input",                         // Form inputs
  "select",                        // Dropdowns
  ".MuiIconButton-root",          // Material-UI icon buttons
  ".MuiMenu-root",                // Context menus
];
```

### Mobile Drag Optimization

Mobile devices receive special handling for touch interactions:

```typescript
import { useMediaQuery, useTheme } from '@mui/material';

const MobileDragOptimization: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  // Apply no-drag class to entire widget on mobile
  const widgetClassName = isMobile ? "no-drag" : "";

  return (
    <Card className={widgetClassName}>
      {/* Widget content */}
    </Card>
  );
};
```

### Horizontal Gap Removal

The system automatically removes horizontal gaps for cleaner layouts:

```typescript
export function removeHorizontalGaps(layout: Layout[]): Layout[] {
  const sorted = [...layout].sort((a, b) => a.y - b.y || a.x - b.x);

  for (let i = 0; i < sorted.length; i++) {
    const item = sorted[i];
    
    // Try to move each widget as far left as possible
    while (item.x > 0) {
      const newX = item.x - 1;

      // Check for collisions with other widgets
      const collides = sorted.some((other) =>
        other !== item &&
        other.y < item.y + item.h &&      // Vertical overlap check
        other.y + other.h > item.y &&
        other.x < newX + item.w &&        // Horizontal overlap check
        other.x + other.w > newX
      );

      if (collides) break;
      item.x = newX;
    }
  }

  return sorted;
}
```

## Widget Positioning and Layout Management

### Position Persistence

Widget positions are automatically saved to the database:

```typescript
const handleLayoutChange = async (
  currentLayout: Layout[],
  allLayouts: Layouts
) => {
  // Apply horizontal gap removal
  const compactedLayouts: Layouts = {};
  Object.keys(allLayouts).forEach((breakpoint) => {
    compactedLayouts[breakpoint] = removeHorizontalGaps(allLayouts[breakpoint]);
  });

  setLayouts(compactedLayouts);
  onLayoutChange(currentLayout, compactedLayouts);

  // Save position changes to database
  if (!readonly && projectId) {
    try {
      // Sort layout items by their visual position (y first, then x)
      const sortedLayout = [...currentLayout].sort((a, b) => {
        if (a.y !== b.y) return a.y - b.y;
        return a.x - b.x;
      });

      // Update each widget's position based on sorted order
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

### Layout State Management

The grid maintains layout state across breakpoints and user sessions:

```typescript
const [layouts, setLayouts] = useState<Layouts>({});

// Initialize layouts when widgets are loaded
useEffect(() => {
  if (widgets.length > 0) {
    setLayouts(generateLayouts());
  }
}, [widgets]);

// Refresh widgets when dashboard loading completes
useEffect(() => {
  if (!dashboardLoading) {
    refresh();
  }
}, [dashboardLoading]);
```

### Loading States and Skeletons

The grid provides sophisticated loading states with realistic skeletons:

```typescript
const LoadingGrid: React.FC = () => {
  const skeletonLayouts = {
    lg: Array.from({ length: 6 }).map((_, i) => ({
      i: `skeleton-${i}`,
      x: (i % 3) * 4,
      y: Math.floor(i / 3) * 4,
      w: 4,
      h: 4,
    })),
    // ... other breakpoints
  };

  return (
    <ResponsiveReactGridLayout
      className="layout"
      layouts={skeletonLayouts}
      breakpoints={breakpoints}
      cols={cols}
      rowHeight={rowHeight}
      isDraggable={false}
      isResizable={false}
      compactType="vertical"
    >
      {Array.from({ length: 6 }).map((_, index) => (
        <SkeletonWidget key={`skeleton-${index}`} type={index % 4} />
      ))}
    </ResponsiveReactGridLayout>
  );
};

// Different skeleton types for variety
const SkeletonWidget: React.FC<{ type: number }> = ({ type }) => {
  const skeletonContent = {
    0: <ChartSkeleton />,      // Chart-like skeleton
    1: <TableSkeleton />,      // Table-like skeleton
    2: <StatsSkeleton />,      // Stats-like skeleton
    3: <TextSkeleton />,       // Text-like skeleton
  };

  return (
    <Box sx={{ border: "1px solid rgba(0, 0, 0, 0.08)", p: 2, borderRadius: 2 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", mb: 2 }}>
        <Skeleton variant="text" width={`${40 + (type % 3) * 10}%`} height={24} />
        <Skeleton variant="circular" width={24} height={24} />
      </Box>
      {skeletonContent[type]}
    </Box>
  );
};
```

## User Interactions and Widget Management

### Widget Context Menu

Each widget provides a comprehensive context menu with multiple actions:

```typescript
interface WidgetContextMenuProps {
  widgetId: string;
  onDelete: () => void;
  onReference: (widgetId: string) => void;
  onEdit: () => void;
  onExport: () => void;
}

const WidgetContextMenu: React.FC<WidgetContextMenuProps> = ({
  widgetId,
  onDelete,
  onReference,
  onEdit,
  onExport,
}) => {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  return (
    <>
      <IconButton
        size="small"
        className="no-drag"
        onClick={(e) => {
          e.stopPropagation();
          setAnchorEl(e.currentTarget);
        }}
      >
        <MoreVertIcon fontSize="small" />
      </IconButton>

      <Menu
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
        anchorEl={anchorEl}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <MenuItem onClick={onDelete}>
          <DeleteIcon fontSize="small" />
          <Box ml={1}>Delete</Box>
        </MenuItem>
        
        <MenuItem onClick={() => onReference(widgetId)}>
          <RateReviewIcon fontSize="small" />
          <Box ml={1}>Reference in Chat</Box>
        </MenuItem>
        
        <MenuItem onClick={onEdit}>
          <FormatPaintIcon fontSize="small" />
          <Box ml={1}>Edit</Box>
        </MenuItem>
        
        <MenuItem onClick={onExport}>
          <ImageIcon fontSize="small" />
          <Box ml={1}>Export Widget to PNG</Box>
        </MenuItem>
      </Menu>
    </>
  );
};
```

### Widget Editing System

Widgets support in-place editing through modal dialogs:

```typescript
interface EditWidgetDialogProps {
  open: boolean;
  onClose: () => void;
  onSave: () => Promise<void>;
  name: string;
  setName: (name: string) => void;
  loading?: boolean;
  error?: string | null;
}

const EditWidgetDialog: React.FC<EditWidgetDialogProps> = ({
  open,
  onClose,
  onSave,
  name,
  setName,
  loading = false,
  error = null
}) => {
  const handleSave = async () => {
    if (!name.trim()) return;
    await onSave();
  };

  return (
    <ResponsiveDialog
      open={open}
      title="Edit Widget"
      onClose={onClose}
      actions={
        <>
          <Button onClick={onClose} color="secondary" disabled={loading}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="primary"
            onClick={handleSave}
            disabled={loading || !name.trim()}
            startIcon={loading ? <CircularProgress size={18} /> : null}
          >
            {loading ? "Saving..." : "Save"}
          </Button>
        </>
      }
    >
      <Box sx={{ mt: 2 }}>
        <CustomTextField
          label="Widget Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={!!error}
          showError={!!error}
          autoFocus
        />
      </Box>
    </ResponsiveDialog>
  );
};
```

### Widget Deletion Workflow

Safe widget deletion with confirmation dialogs:

```typescript
const DeleteWidgetDialog: React.FC<DeleteWidgetDialogProps> = ({
  open,
  onDelete,
  onClose,
}) => {
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    setLoading(true);
    try {
      await onDelete();
      onClose(); // Only close on success
    } catch (err) {
      console.error("Failed to delete widget:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ResponsiveDialog
      open={open}
      title="Delete Widget?"
      onClose={onClose}
      actions={
        <>
          <Button onClick={onClose} color="secondary" disabled={loading}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleDelete}
            disabled={loading}
            startIcon={loading ? <CircularProgress size={18} /> : null}
          >
            {loading ? "Deleting..." : "Delete"}
          </Button>
        </>
      }
    >
      <Typography>
        Are you sure you want to delete this widget? This action cannot be undone.
      </Typography>
    </ResponsiveDialog>
  );
};
```

## Export and Sharing Capabilities

### Widget Export System

Individual widgets can be exported as PNG images:

```typescript
import html2canvas from "html2canvas";

export const exportWidgetToPng = async (
  widgetElement: HTMLElement, 
  widgetName: string
) => {
  try {
    if (!widgetElement) {
      throw new Error('Widget element not found');
    }

    console.debug('Exporting widget:', widgetName);

    const canvas = await html2canvas(widgetElement, {
      scale: 2,           // Higher quality
      useCORS: true,      // Handle cross-origin images
      logging: false,     // Disable debug logging
    });

    const link = document.createElement('a');
    link.download = `perplexigrid-widget.png`;
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();

  } catch (error) {
    console.error('Error exporting widget:', error);
    throw error;
  }
};
```

### Dashboard Export System

Complete dashboards can be exported in multiple formats:

```typescript
export type ExportFormat = 'PDF' | 'PNG' | 'JSON';

export const exportGrid = async (format: ExportFormat, projectName: string) => {
  try {
    const gridElement = document.getElementById('grid-container');
    
    if (!gridElement) {
      throw new Error('Grid element not found');
    }

    // Capture the full grid content, including scrollable areas
    const gridContent = gridElement.querySelector('.layout') || gridElement;
    const scrollWidth = gridContent.scrollWidth * 1.5;
    const scrollHeight = gridContent.scrollHeight;

    const canvas = await html2canvas(gridElement, {
      scale: 2,
      useCORS: true,
      logging: false,
      width: scrollWidth,
      height: scrollHeight,
      windowWidth: scrollWidth,
      windowHeight: scrollHeight,
      scrollX: 0,
      scrollY: 0
    });

    if (format === 'PDF') {
      await exportToPDF(canvas, projectName);
    } else if (format === 'PNG') {
      await exportToPNG(canvas, projectName);
    } else if (format === 'JSON') {
      await exportToJSON(projectName);
    }
  } catch (error) {
    console.error('Error exporting grid:', error);
    throw error;
  }
};
```

### PDF Export with Branding

PDF exports include professional branding and layout:

```typescript
const exportToPDF = async (canvas: HTMLCanvasElement, projectName: string) => {
  const pdf = new jsPDF('p', 'mm', 'a4');
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  
  const imgWidth = pageWidth - 20; // 10mm margin on each side
  const imgHeight = (canvas.height * imgWidth) / canvas.width;
  
  // Add title
  const dashboardTitle = projectName || 'Dashboard';
  pdf.setFontSize(18);
  pdf.text(dashboardTitle, pageWidth / 2, 15, { align: 'center' });
  
  // Add dashboard image
  pdf.addImage(canvas.toDataURL('image/jpeg', 1.0), 'JPEG', 10, 25, imgWidth, imgHeight);
  
  // Add footer with branding
  const footerY = pageHeight - 10;
  pdf.setFontSize(10);
  pdf.setTextColor('#6C757D');
  pdf.text('Created with', 10, footerY);
  
  // Add logo
  const logoWidth = 28;
  const logoHeight = 7;
  const textWidth = pdf.getTextWidth('Created with');
  pdf.addImage(pngLogo, 'PNG', 10 + textWidth + 2, footerY - 5, logoWidth, logoHeight);

  pdf.save('perplexigrid-dashboard.pdf');
};
```

### PNG Export with Template

PNG exports include title and branding elements:

```typescript
const exportToPNG = async (canvas: HTMLCanvasElement, projectName: string) => {
  const templateCanvas = document.createElement('canvas');
  const ctx = templateCanvas.getContext('2d');
  
  // Add padding for title and footer
  const padding = 60;
  templateCanvas.width = canvas.width;
  templateCanvas.height = canvas.height + padding;
  
  if (ctx) {
    // White background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, templateCanvas.width, templateCanvas.height);
    
    // Add title
    const dashboardTitle = projectName || 'Dashboard';
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(dashboardTitle, templateCanvas.width / 2, 30);
    
    // Add dashboard content
    ctx.drawImage(canvas, 0, 50);
    
    // Add footer branding
    const footerY = templateCanvas.height - 15;
    ctx.font = '12px Arial';
    ctx.fillStyle = '#6C757D';
    ctx.textAlign = 'left';
    ctx.fillText('Created by', 20, footerY);
    
    // Add logo
    const logoImg = new Image();
    logoImg.onload = () => {
      const logoWidth = 40;
      const logoHeight = 20;
      const textWidth = ctx.measureText('Created with').width;
      ctx.drawImage(logoImg, 20 + textWidth + 5, footerY - 15, logoWidth, logoHeight);
      
      // Download the image
      const link = document.createElement('a');
      link.download = 'perplexigrid-dashboard.png';
      link.href = templateCanvas.toDataURL('image/png', 1.0);
      link.click();
    };
    logoImg.src = pngLogo;
  }
};
```

### Export Menu Interface

The export menu provides a comprehensive interface for all export options:

```typescript
interface ExportMenuProps {
  setExportMenuOpen: (open: boolean) => void;
  exportMenuOpen: boolean;
  shareMenuAnchor: HTMLElement | null;
  setIsShareModalOpen: (open: boolean) => void;
  projectName: string;
  projectId: string;
  exportOnly?: boolean;
}

const ExportMenu: React.FC<ExportMenuProps> = ({
  setExportMenuOpen,
  exportMenuOpen,
  shareMenuAnchor,
  setIsShareModalOpen,
  projectName,
  projectId,
  exportOnly = false,
}) => {
  const { createShareLink } = useProjectShare(projectId);

  const handleCopyLink = async () => {
    const url = await createShareLink();
    if (url === null) {
      showSnackbar("Failed to create share link", "error");
      return;
    }
    navigator.clipboard.writeText(url);
    showSnackbar("Board link has been copied to clipboard", "info");
    handleExportMenuClose();
  };

  const handleExport = (format: string) => {
    exportGrid(format as ExportFormat, projectName);
    handleExportMenuClose();
  };

  return (
    <Menu
      anchorEl={shareMenuAnchor}
      open={exportMenuOpen}
      onClose={() => setExportMenuOpen(false)}
      elevation={1}
      sx={{ "& .MuiPaper-root": { borderRadius: "8px", width: "270px" } }}
    >
      {!exportOnly && (
        <>
          <Typography sx={{ px: 2, py: 1, fontWeight: "bold" }}>
            Share Options
          </Typography>
          <MenuItem onClick={handleCopyLink} sx={{ gap: 2 }}>
            <ContentCopyIcon fontSize="small" />
            Copy link
          </MenuItem>
          <MenuItem onClick={() => setIsShareModalOpen(true)} sx={{ gap: 2 }}>
            <PersonAddIcon fontSize="small" />
            Invite users
          </MenuItem>
          <Divider />
        </>
      )}
      
      <Typography sx={{ px: 2, py: 1, fontWeight: "bold" }}>
        Export As
      </Typography>
      
      <MenuItem onClick={() => handleExport("PNG")} sx={{ gap: 2 }}>
        <ImageIcon fontSize="small" />
        PNG Image
      </MenuItem>
      <MenuItem onClick={() => handleExport("PDF")} sx={{ gap: 2 }}>
        <PictureAsPdfIcon fontSize="small" />
        PDF Document
      </MenuItem>
      <MenuItem onClick={() => handleExport("JSON")} sx={{ gap: 2 }} disabled>
        <FileDownloadIcon fontSize="small" />
        JSON Data (coming soon)
      </MenuItem>
    </Menu>
  );
};
```

## Real-time Collaboration Features

### Live Widget Updates

The system supports real-time collaboration through Supabase subscriptions:

```typescript
// Subscribe to widget changes for real-time updates
const subscribeToWidgetChanges = (projectId: string) => {
  return supabase
    .channel(`project-${projectId}`)
    .on('postgres_changes', 
        { 
          event: '*', 
          schema: 'public', 
          table: 'widgets', 
          filter: `project_id=eq.${projectId}` 
        },
        (payload) => {
          // Handle real-time widget updates
          updateWidgetState(payload.new);
        }
    )
    .subscribe();
};
```

### Collaborative Editing

Multiple users can work on the same dashboard simultaneously:

```typescript
// Handle collaborative widget updates
const handleCollaborativeUpdate = (payload: any) => {
  if (payload.eventType === 'INSERT') {
    // New widget added by another user
    addWidgetToGrid(payload.new);
  } else if (payload.eventType === 'UPDATE') {
    // Widget modified by another user
    updateWidgetInGrid(payload.new);
  } else if (payload.eventType === 'DELETE') {
    // Widget deleted by another user
    removeWidgetFromGrid(payload.old.id);
  }
};
```

## Performance Optimization

### Grid Rendering Optimization

```typescript
// Optimize grid rendering for large numbers of widgets
const OptimizedGrid: React.FC = () => {
  const [visibleWidgets, setVisibleWidgets] = useState<Widget[]>([]);
  
  // Virtual scrolling for large dashboards
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            // Load widget when it becomes visible
            loadWidget(entry.target.id);
          }
        });
      },
      { threshold: 0.1 }
    );

    // Observe all widget containers
    document.querySelectorAll('.widget-container').forEach((widget) => {
      observer.observe(widget);
    });

    return () => observer.disconnect();
  }, []);
};
```

### Layout Calculation Optimization

```typescript
// Debounce layout changes to improve performance
import { debounce } from 'lodash';

const debouncedLayoutChange = debounce(
  (layout: Layout[], allLayouts: Layouts) => {
    handleLayoutChange(layout, allLayouts);
  },
  300
);
```

## Accessibility Features

### Keyboard Navigation

```typescript
// Keyboard navigation support
const handleKeyDown = (event: KeyboardEvent) => {
  if (event.key === 'Tab') {
    // Focus management for widget navigation
    focusNextWidget();
  } else if (event.key === 'Enter' || event.key === ' ') {
    // Activate widget context menu
    openWidgetMenu();
  } else if (event.key === 'Delete') {
    // Delete focused widget
    deleteSelectedWidget();
  }
};
```

### Screen Reader Support

```typescript
// ARIA labels and descriptions for widgets
const AccessibleWidget: React.FC<WidgetProps> = ({ widget }) => {
  return (
    <div
      role="img"
      aria-label={`${widget.type} widget: ${widget.name}`}
      aria-description={`Interactive ${widget.type} showing ${widget.data.title}`}
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      {/* Widget content */}
    </div>
  );
};
```

## Error Handling and Recovery

### Grid Error Boundaries

```typescript
class GridErrorBoundary extends React.Component {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, errorInfo: null };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error('Grid error:', error, errorInfo);
    this.setState({ errorInfo });
  }

  render() {
    if (this.state.hasError) {
      return (
        <Box
          display="flex"
          flexDirection="column"
          alignItems="center"
          justifyContent="center"
          height="100%"
          p={4}
        >
          <Typography variant="h6" color="error" gutterBottom>
            Dashboard Error
          </Typography>
          <Typography color="text.secondary" align="center">
            Something went wrong with the dashboard layout. Please refresh the page.
          </Typography>
          <Button
            variant="contained"
            onClick={() => window.location.reload()}
            sx={{ mt: 2 }}
          >
            Refresh Page
          </Button>
        </Box>
      );
    }

    return this.props.children;
  }
}
```

### Layout Recovery

```typescript
// Recover from invalid layout states
const recoverLayout = (layouts: Layouts): Layouts => {
  const recoveredLayouts: Layouts = {};
  
  Object.keys(layouts).forEach((breakpoint) => {
    const layout = layouts[breakpoint];
    
    // Fix overlapping widgets
    const fixedLayout = layout.map((item, index) => {
      // Ensure no negative positions
      item.x = Math.max(0, item.x);
      item.y = Math.max(0, item.y);
      
      // Ensure minimum sizes
      item.w = Math.max(1, item.w);
      item.h = Math.max(1, item.h);
      
      return item;
    });
    
    recoveredLayouts[breakpoint] = fixedLayout;
  });
  
  return recoveredLayouts;
};
```

## Reference Files

- **Dashboard Grid**: #[[file:client/src/app/dashboard/components/layout/DashboardGrid.tsx]]
- **Dashboard Utilities**: #[[file:client/src/app/dashboard/util/DashboardUtil.tsx]]
- **Widget Export**: #[[file:client/src/app/dashboard/components/widgets/util/exportWidget.ts]]
- **Grid Export**: #[[file:client/src/app/dashboard/components/export/util/exportGridUtil.ts]]
- **Export Menu**: #[[file:client/src/app/dashboard/components/export/ExportMenu.tsx]]
- **Edit Widget Dialog**: #[[file:client/src/app/dashboard/components/widgets/dialogs/EditWidgetDialog.tsx]]
- **Delete Widget Dialog**: #[[file:client/src/app/dashboard/components/widgets/dialogs/DeleteWidgetDialog.tsx]]
- **Widget Base**: #[[file:client/src/app/dashboard/components/widgets/WidgetBase.tsx]]
- **Widget Architecture**: #[[file:.kiro/steering/widget-architecture-documentation.md]]
- **ECharts Integration**: #[[file:.kiro/steering/echarts-integration-theming.md]]