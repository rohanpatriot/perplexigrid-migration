# Widget Management API Routes

This document describes the widget management API routes implemented for the PerplexiGrid migration.

## Overview

The widget management system provides comprehensive CRUD operations, bulk position updates for drag-and-drop functionality, widget duplication, and export capabilities. All routes include proper authentication, authorization, and data validation using Zod schemas.

## API Routes

### 1. Widget Collection Routes

#### GET `/api/projects/[id]/widgets`
- **Description**: Get all widgets for a project
- **Authentication**: Required
- **Authorization**: User must own the project
- **Response**: Array of widgets ordered by position

#### POST `/api/projects/[id]/widgets`
- **Description**: Create a new widget
- **Authentication**: Required
- **Authorization**: User must own the project
- **Body**: `CreateWidgetRequest`
- **Validation**: Widget data validated against type-specific Zod schemas
- **Response**: Created widget with auto-assigned position

#### PUT `/api/projects/[id]/widgets`
- **Description**: Bulk update widget positions (for drag-and-drop)
- **Authentication**: Required
- **Authorization**: User must own the project
- **Body**: `BulkPositionUpdateRequest`
- **Response**: Success message with update count

### 2. Individual Widget Routes

#### GET `/api/projects/[id]/widgets/[widgetId]`
- **Description**: Get a specific widget
- **Authentication**: Required
- **Authorization**: User must own the project and widget must belong to project
- **Response**: Widget data

#### PUT `/api/projects/[id]/widgets/[widgetId]`
- **Description**: Update a specific widget
- **Authentication**: Required
- **Authorization**: User must own the project and widget must belong to project
- **Body**: `UpdateWidgetRequest`
- **Validation**: Widget data validated if type is changed
- **Response**: Updated widget

#### DELETE `/api/projects/[id]/widgets/[widgetId]`
- **Description**: Delete a specific widget
- **Authentication**: Required
- **Authorization**: User must own the project and widget must belong to project
- **Side Effects**: Automatically reorders remaining widgets
- **Response**: Success message

### 3. Widget Actions

#### POST `/api/projects/[id]/widgets/[widgetId]/duplicate`
- **Description**: Duplicate a widget
- **Authentication**: Required
- **Authorization**: User must own the project and widget must belong to project
- **Response**: Duplicated widget with "(Copy)" suffix and new position

#### POST `/api/projects/[id]/widgets/[widgetId]/export`
- **Description**: Export a widget in various formats
- **Authentication**: Required
- **Authorization**: User must own the project and widget must belong to project
- **Body**: `WidgetExportRequest`
- **Supported Formats**: JSON, PNG metadata, PDF metadata
- **Response**: Export data or metadata for client-side rendering

#### GET `/api/projects/[id]/widgets/[widgetId]/export`
- **Description**: Get export options for a widget
- **Authentication**: Required
- **Authorization**: User must own the project and widget must belong to project
- **Response**: Available export formats and options

## Data Validation

### Widget Types Supported
The system supports 22 widget types with comprehensive validation:

**Basic Charts**: LineChart, BarChart, PieChart, AreaChart, PlotChart
**Advanced Charts**: HeatMap, WordCloud, BubbleChart, TreeMap, Histogram, ScatterPlot, BoxPlot
**Metrics**: KPI, StatsCard, Progress, Gauge
**Data Display**: Table, Text, SmallText, Image, Timeline, Map

### Validation Schemas
- Each widget type has a specific Zod schema for data validation
- Widget creation and updates validate against type-specific schemas
- Position updates validate widget ownership and numeric constraints
- Export requests validate format and quality parameters

## Error Handling

### Authentication Errors
- **401 Unauthorized**: Missing or invalid session
- **403 Forbidden**: Widget doesn't belong to project

### Validation Errors
- **400 Bad Request**: Invalid request body or widget data
- **404 Not Found**: Project or widget not found

### Server Errors
- **500 Internal Server Error**: Database or unexpected errors
- All errors include structured error messages and timestamps

## Security Features

### Authorization Checks
1. **Session Validation**: All routes require valid user session
2. **Project Ownership**: User must own the project to access widgets
3. **Widget Ownership**: Widget must belong to the specified project
4. **Data Validation**: All input data validated against schemas

### Data Integrity
- **Atomic Operations**: Widget creation/deletion updates project counts
- **Position Management**: Automatic position assignment and reordering
- **Transaction Safety**: Critical operations use database transactions

## Performance Considerations

### Database Optimization
- **Indexed Queries**: All queries use indexed fields (projectId, position)
- **Selective Loading**: Only required fields loaded for operations
- **Batch Updates**: Position updates processed in transactions

### Validation Efficiency
- **Schema Caching**: Zod schemas compiled once and reused
- **Type-Specific Validation**: Only validates data for the specific widget type
- **Early Validation**: Request validation before database operations

## Integration with Frontend

### Drag-and-Drop Support
- Bulk position updates support React Grid Layout integration
- Automatic position compaction after deletions
- Real-time position synchronization

### Export Integration
- JSON export provides complete widget data
- PNG/PDF export returns metadata for client-side rendering
- Export URLs support direct download links

### Error Handling
- Structured error responses for consistent frontend handling
- Validation errors include field-specific messages
- HTTP status codes follow REST conventions

## Testing

The API routes include comprehensive error handling and have been validated for:
- TypeScript type safety
- Zod schema validation
- Database operation integrity
- Authentication and authorization flows
- Error response consistency

## Future Enhancements

Potential improvements for future iterations:
- Widget versioning and history
- Collaborative editing with conflict resolution
- Advanced export formats (SVG, Excel)
- Widget templates and presets
- Performance analytics and monitoring