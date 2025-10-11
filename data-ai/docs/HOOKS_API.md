# Hooks API Documentation

This document provides comprehensive documentation for custom React hooks used throughout the Data-AI application.

## Overview

The hooks in this application follow React best practices and provide reusable state management and side effects for common UI patterns. All hooks are built with TypeScript for full type safety and include proper error handling.

## Data Source Management Hooks

### useDataSourceDialogs

A comprehensive hook for managing data source dialog states and operations, including add, delete, and update functionality.

**Location**: `hooks/use-data-source-dialogs.ts`

#### Interface

```typescript
interface UseDataSourceDialogsProps {
  projectId?: string;
  onSuccess?: () => void;
}

interface DataSource {
  id: string;
  name: string;
  path: string;
  isLink: boolean;
  addedByAi: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

#### Usage

```typescript
import { useDataSourceDialogs } from "@/hooks/use-data-source-dialogs";

function DataSourcesPanel({ projectId }: { projectId: string }) {
  const {
    addDialog,
    deleteDialog,
    openAddDialog,
    closeAddDialog,
    openDeleteDialog,
    closeDeleteDialog,
    handleAddDataSource,
    handleDeleteDataSource,
    handleUpdateDataSource,
  } = useDataSourceDialogs({
    projectId,
    onSuccess: refreshDataSources,
  });

  return (
    <div>
      <button onClick={openAddDialog}>Add Data Source</button>
      {/* Dialog components */}
    </div>
  );
}
```

#### Return Value

The hook returns an object with the following properties:

##### Dialog States

- **`addDialog`**: Object containing add dialog state and setters

  - `open: boolean` - Whether the add dialog is open
  - `name: string` - Current name input value
  - `sourceType: "file" | "url"` - Selected source type
  - `url: string` - Current URL input value
  - `file: File | null` - Selected file
  - `isLoading: boolean` - Whether add operation is in progress
  - `error: string | null` - Current error message
  - `setName: (name: string) => void` - Update name input
  - `setSourceType: (type: "file" | "url") => void` - Update source type
  - `setUrl: (url: string) => void` - Update URL input
  - `setFile: (file: File) => void` - Update selected file

- **`deleteDialog`**: Object containing delete dialog state
  - `open: boolean` - Whether the delete dialog is open
  - `dataSource: DataSource | null` - Data source to be deleted
  - `isLoading: boolean` - Whether delete operation is in progress

##### Dialog Actions

- **`openAddDialog: () => void`** - Opens the add data source dialog with reset form
- **`closeAddDialog: () => void`** - Closes the add dialog with animation delay
- **`openDeleteDialog: (dataSource: DataSource) => void`** - Opens delete confirmation dialog
- **`closeDeleteDialog: () => void`** - Closes the delete dialog

##### API Actions

- **`handleAddDataSource: () => Promise<void>`** - Submits new data source creation
- **`handleDeleteDataSource: () => Promise<void>`** - Confirms data source deletion
- **`handleUpdateDataSource: (id: string, newName: string) => Promise<void>`** - Updates data source name

#### Features

##### Form State Management

- Automatic form reset on dialog close
- Input validation and error handling
- Loading states during API operations
- File and URL input support

##### API Integration

- RESTful API calls to `/api/projects/{projectId}/datasources`
- Proper error handling with user-friendly messages
- Success notifications using Sonner toast
- Automatic refresh callback on successful operations

##### Type Safety

- Full TypeScript support with proper interfaces
- Discriminated union for source types (file vs URL)
- Null safety for optional parameters

##### Error Handling

- Comprehensive error catching and logging
- User-friendly error messages
- Form-level error display
- Toast notifications for operation feedback

#### Implementation Details

##### Add Data Source Flow

1. User opens add dialog via `openAddDialog()`
2. Form state is managed through dialog setters
3. On submit, `handleAddDataSource()` validates inputs
4. FormData is constructed based on source type (file/URL)
5. API request is made with proper error handling
6. Success triggers toast notification and callback
7. Dialog closes automatically on success

##### Delete Data Source Flow

1. User clicks delete on a data source
2. `openDeleteDialog(dataSource)` opens confirmation
3. `handleDeleteDataSource()` makes DELETE request
4. Success triggers notification and refresh callback
5. Dialog closes automatically

##### Update Data Source Flow

1. Inline editing triggers `handleUpdateDataSource()`
2. PUT request updates the data source name
3. Success/error handling with toast notifications
4. Throws error for component-level handling if needed

#### Dependencies

- **React**: `useState`, `useCallback` for state management
- **Sonner**: Toast notifications for user feedback
- **Fetch API**: HTTP requests to backend endpoints

#### Error Scenarios

The hook handles several error scenarios:

1. **Missing Project ID**: Operations fail gracefully if no project ID provided
2. **Network Errors**: Fetch failures are caught and displayed to user
3. **Validation Errors**: Missing required fields show appropriate messages
4. **Server Errors**: Backend error responses are parsed and displayed
5. **File Upload Errors**: File size/type validation (handled by backend)

#### Best Practices

1. **Always provide `onSuccess` callback** for data refresh after operations
2. **Handle loading states** in UI components using the provided loading flags
3. **Display error messages** from the dialog state in form components
4. **Use proper TypeScript types** when working with DataSource objects
5. **Implement proper cleanup** if component unmounts during operations

### useDataSources

A hook for fetching and managing data sources for a project.

**Location**: `hooks/use-data-sources.ts`

#### Usage

```typescript
import { useDataSources } from "@/hooks/use-data-sources";

function DataSourcesList({ projectId }: { projectId: string }) {
  const { dataSources, isLoading, error, refreshDataSources } =
    useDataSources(projectId);

  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div>
      {dataSources?.map((source) => (
        <div key={source.id}>{source.name}</div>
      ))}
      <button onClick={refreshDataSources}>Refresh</button>
    </div>
  );
}
```

## Chat Management Hooks

### useMessages

A hook for managing AI chat messages and conversation state.

**Location**: `hooks/use-messages.ts`

#### Usage

```typescript
import { useMessages } from "@/hooks/use-messages";

function ChatInterface({ projectId }: { projectId: string }) {
  const { messages, isLoading, sendMessage, clearMessages } =
    useMessages(projectId);

  return (
    <div>
      {messages.map((message) => (
        <div key={message.id}>{message.content}</div>
      ))}
      <button onClick={() => sendMessage("Hello AI!")}>Send Message</button>
    </div>
  );
}
```

## Project Management Hooks

### useProjects

A hook for managing user projects.

**Location**: `hooks/use-projects.ts`

### useProjectDialogs

A hook for managing project dialog states (add, edit, delete).

**Location**: `hooks/use-project-dialogs.ts`

## Widget Management Hooks

### useWidgetPositions

A hook for managing widget positions in the dashboard grid.

**Location**: `hooks/use-widget-positions.ts`

## Utility Hooks

### useAuth

A hook for managing authentication state.

**Location**: `hooks/use-auth.ts`

### useMobile

A hook for detecting mobile device breakpoints.

**Location**: `hooks/use-mobile.ts`

### useDashboardExport

A hook for managing dashboard export functionality.

**Location**: `hooks/use-dashboard-export.ts`

## Hook Development Guidelines

### Best Practices

1. **Use TypeScript**: All hooks should be fully typed with proper interfaces
2. **Error Handling**: Implement comprehensive error handling with user-friendly messages
3. **Loading States**: Provide loading indicators for async operations
4. **Cleanup**: Use proper cleanup in useEffect hooks
5. **Memoization**: Use useCallback and useMemo appropriately for performance
6. **Naming**: Follow the `use[Feature][Action]` naming convention

### Common Patterns

#### API Integration Pattern

```typescript
const [data, setData] = useState<T[]>([]);
const [isLoading, setIsLoading] = useState(false);
const [error, setError] = useState<string | null>(null);

const fetchData = useCallback(async () => {
  setIsLoading(true);
  setError(null);
  try {
    const response = await fetch("/api/endpoint");
    if (!response.ok) throw new Error("Failed to fetch");
    const result = await response.json();
    setData(result);
  } catch (err) {
    setError(err instanceof Error ? err.message : "Unknown error");
  } finally {
    setIsLoading(false);
  }
}, []);
```

#### Dialog State Pattern

```typescript
const [dialog, setDialog] = useState({
  open: false,
  data: null,
  isLoading: false,
});

const openDialog = useCallback((data) => {
  setDialog({ open: true, data, isLoading: false });
}, []);

const closeDialog = useCallback(() => {
  setDialog((prev) => ({ ...prev, open: false }));
}, []);
```

#### Form State Pattern

```typescript
const [form, setForm] = useState({
  field1: "",
  field2: "",
  errors: {},
});

const updateField = useCallback((field: string, value: string) => {
  setForm((prev) => ({
    ...prev,
    [field]: value,
    errors: { ...prev.errors, [field]: null },
  }));
}, []);
```

## Testing Hooks

### Unit Testing Pattern

```typescript
import { renderHook, act } from "@testing-library/react";
import { useDataSourceDialogs } from "@/hooks/use-data-source-dialogs";

describe("useDataSourceDialogs", () => {
  it("should open and close add dialog", () => {
    const { result } = renderHook(() => useDataSourceDialogs());

    act(() => {
      result.current.openAddDialog();
    });

    expect(result.current.addDialog.open).toBe(true);

    act(() => {
      result.current.closeAddDialog();
    });

    expect(result.current.addDialog.open).toBe(false);
  });
});
```

### Integration Testing

Test hooks with actual API calls using MSW (Mock Service Worker) for realistic testing scenarios.

## Performance Considerations

1. **Memoization**: Use `useCallback` and `useMemo` to prevent unnecessary re-renders
2. **Debouncing**: Implement debouncing for search and input operations
3. **Lazy Loading**: Load data only when needed
4. **Cleanup**: Properly cleanup subscriptions and timeouts
5. **Error Boundaries**: Implement error boundaries for hook failures

## Migration Notes

When migrating from the original PerplexiGrid implementation:

1. **Maintain Interface Compatibility**: Keep the same hook interfaces for easy component migration
2. **Preserve State Management**: Ensure state management patterns remain consistent
3. **Error Handling**: Maintain the same error handling patterns
4. **Performance**: Match or improve performance characteristics
5. **Type Safety**: Add proper TypeScript types while maintaining functionality
