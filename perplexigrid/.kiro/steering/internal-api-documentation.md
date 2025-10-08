---
inclusion: always
---

# Internal API Documentation

## Overview

PerplexiGrid's internal API layer provides a comprehensive interface for managing projects, widgets, data sources, messages, and project sharing. Built on top of Supabase, the API offers type-safe operations with automatic authentication and error handling.

## API Architecture

### Client-Side API Structure

The API is organized into modular services, each handling a specific domain:

```typescript
// Main API entry point
export const API = {
  projects: ProjectsAPI,        // Project CRUD operations
  dataSources: DataSourcesAPI,  // Data source management
  widgets: WidgetsAPI,          // Widget lifecycle management
  projectShares: ProjectSharesAPI // Sharing and collaboration
};
```

### Supabase Client Configuration

```typescript
// Supabase client initialization
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_KEY;
export const supabase = createClient(supabaseUrl, supabaseKey);
```

**Configuration Requirements:**
- `VITE_SUPABASE_URL`: Supabase project URL
- `VITE_SUPABASE_KEY`: Public anonymous key for client operations

## Authentication and Session Management

### Authentication Flow

All API operations automatically handle authentication through Supabase Auth:

```typescript
// Automatic user authentication
const user_id = (await supabase.auth.getUser()).data.user?.id;

// Row Level Security ensures data isolation
const { data, error } = await supabase
  .from("projects")
  .select("*")
  .eq("user_id", user_id);  // Automatic user filtering
```

### Session Headers

Supabase automatically includes authentication headers in all requests:

```typescript
// Headers automatically included by Supabase client
{
  "Authorization": "Bearer <jwt_token>",
  "apikey": "<supabase_anon_key>",
  "Content-Type": "application/json"
}
```

### Token Management

- **Automatic Refresh**: JWT tokens are refreshed automatically
- **Session Persistence**: Sessions persist across browser restarts
- **Multi-tab Sync**: Authentication state synchronized across tabs

## Projects API

### Interface Definition

```typescript
interface Project {
  id: string;                    // UUID primary key
  name: string;                  // Project name
  description?: string;          // Optional description
  sources_number: number;        // Count of data sources
  widgets_number: number;        // Count of widgets
  created_at: string;           // ISO timestamp
  theme: string;                // Theme identifier
  shared_with?: string[];       // Array of collaborator emails
}
```

### API Methods

#### Get All Projects
```typescript
ProjectsAPI.getAll(): Promise<Project[]>
```

**Description**: Retrieves all projects for the authenticated user

**SQL Query**:
```sql
SELECT id, name, description, sources_number, widgets_number, created_at
FROM projects 
WHERE user_id = auth.uid()
ORDER BY created_at DESC;
```

**Response Format**:
```typescript
[
  {
    id: "123e4567-e89b-12d3-a456-426614174000",
    name: "Sales Dashboard",
    description: "Q4 2024 sales analysis",
    sources_number: 3,
    widgets_number: 8,
    created_at: "2024-01-15T10:30:00Z"
  }
]
```

#### Create Project
```typescript
ProjectsAPI.create(name: string, description: string): Promise<Project>
```

**Description**: Creates a new project for the authenticated user

**Parameters**:
- `name`: Project name (defaults to "Untitled Project" if empty)
- `description`: Project description (defaults to empty string)

**SQL Query**:
```sql
INSERT INTO projects (name, description, user_id, sources_number, widgets_number)
VALUES ($1, $2, auth.uid(), 0, 0)
RETURNING *;
```

**Error Handling**:
```typescript
try {
  const project = await ProjectsAPI.create("New Project", "Description");
} catch (error) {
  // Handle duplicate name, validation errors, etc.
  console.error("Project creation failed:", error.message);
}
```

#### Update Project
```typescript
ProjectsAPI.update(id: string, name: string, description: string): Promise<Project>
```

**Description**: Updates project name and description

**SQL Query**:
```sql
UPDATE projects 
SET name = $1, description = $2 
WHERE id = $3 AND user_id = auth.uid()
RETURNING *;
```

#### Delete Project
```typescript
ProjectsAPI.delete(id: string): Promise<void>
```

**Description**: Deletes a project and all associated data (cascading delete)

**SQL Query**:
```sql
DELETE FROM projects 
WHERE id = $1 AND user_id = auth.uid();
```

#### Metadata Management
```typescript
// Increment/decrement counters
ProjectsAPI.incrementDataSourcesCount(id: string): Promise<Project>
ProjectsAPI.decrementDataSourcesCount(id: string): Promise<Project>
ProjectsAPI.incrementWidgetsCount(id: string): Promise<Project>
ProjectsAPI.decrementWidgetsCount(id: string): Promise<Project>

// Direct count updates
ProjectsAPI.updateDataSourcesCount(id: string, count: number): Promise<Project>
ProjectsAPI.updateWidgetsCount(id: string, count: number): Promise<Project>
```

#### Theme Management
```typescript
ProjectsAPI.updateTheme(id: string, theme: string): Promise<Project>
```

#### Collaboration Management
```typescript
ProjectsAPI.getSharedWith(id: string): Promise<string[]>
ProjectsAPI.updateSharedWith(id: string, shared_with: string[]): Promise<Project>
```

## Widgets API

### Interface Definition

```typescript
interface Widget {
  id: string;                    // UUID primary key
  created_at: string;           // ISO timestamp
  name: string;                 // Widget display name
  data: JSON;                   // Widget-specific data (ECharts config, etc.)
  widget_type: string;          // Widget type identifier
  customization_type: number;   // Customization level
  position: number;             // Grid position ordering
  project_id: string;          // Foreign key to projects
}
```

### API Methods

#### Get All Widgets
```typescript
WidgetsAPI.getAll(projectId: string): Promise<Widget[]>
```

**Description**: Retrieves all widgets for a specific project, ordered by position

**SQL Query**:
```sql
SELECT * FROM widgets 
WHERE project_id = $1 
ORDER BY position ASC;
```

**Response Format**:
```typescript
[
  {
    id: "widget-123",
    name: "Sales Chart",
    data: {
      type: "LineChart",
      xAxis: ["Jan", "Feb", "Mar"],
      series: [{ name: "Revenue", data: [1000, 1200, 1100] }]
    },
    widget_type: "LineChart",
    position: 0,
    project_id: "project-456"
  }
]
```

#### Get Widget by ID
```typescript
WidgetsAPI.getById(widgetId: string): Promise<Widget | null>
```

**Description**: Retrieves a specific widget by ID

#### Create Widget
```typescript
WidgetsAPI.create(widget: Omit<Widget, "id" | "created_at">): Promise<Widget>
```

**Description**: Creates a new widget and automatically increments project widget count

**SQL Query**:
```sql
INSERT INTO widgets (name, data, widget_type, position, project_id)
VALUES ($1, $2, $3, $4, $5)
RETURNING *;
```

**Automatic Side Effects**:
- Increments `widgets_number` in the parent project
- Handles count update failures gracefully

#### Update Widget
```typescript
WidgetsAPI.update(
  widgetId: string, 
  updates: Partial<Omit<Widget, "id" | "created_at">>
): Promise<Widget>
```

**Description**: Updates widget properties (data, name, position, etc.)

#### Delete Widget
```typescript
WidgetsAPI.delete(widgetId: string): Promise<void>
```

**Description**: Deletes a widget and decrements project widget count

**SQL Query**:
```sql
DELETE FROM widgets WHERE id = $1;
```

#### Position Management
```typescript
WidgetsAPI.updatePositions(updates: { id: string; position: number }[]): Promise<void>
```

**Description**: Bulk update widget positions using database function

**SQL Function**:
```sql
CREATE OR REPLACE FUNCTION update_widget_positions(position_updates jsonb)
RETURNS void AS $$
BEGIN
  -- Bulk update positions in a single transaction
END;
$$ LANGUAGE plpgsql;
```

#### Widget Duplication
```typescript
WidgetsAPI.duplicate(widgetId: string): Promise<Widget>
```

**Description**: Creates a copy of an existing widget with "(Copy)" suffix

## Data Sources API

### Interface Definition

```typescript
interface DataSource {
  id: string;                    // UUID primary key
  created_at: string;           // ISO timestamp
  name: string;                 // Display name
  path: string;                 // File path or URL
  project_id: string;          // Foreign key to projects
  is_link: boolean;            // File upload vs URL
  added_by_ai: boolean;        // AI-discovered vs user-added
}
```

### API Methods

#### Get All Data Sources
```typescript
DataSourcesAPI.getAll(projectId: string): Promise<DataSource[]>
```

**Description**: Retrieves all data sources for a project, ordered by creation date

**SQL Query**:
```sql
SELECT * FROM datasources 
WHERE project_id = $1 
ORDER BY created_at DESC;
```

#### Create File Data Source
```typescript
DataSourcesAPI.createFile({
  file: File,
  name?: string,
  projectId: string
}): Promise<void>
```

**Description**: Uploads a file to Supabase Storage and creates a data source record

**Process Flow**:
1. Generate unique filename with timestamp
2. Upload file to Supabase Storage bucket "files"
3. Create data source record with file path
4. Increment project data sources count

**Storage Path Structure**:
```
files/
├── {user_id}/
│   ├── {timestamp}_{original_filename}
│   └── ...
```

#### Create Link Data Source
```typescript
DataSourcesAPI.createLink({
  url: string,
  name: string,
  projectId: string
}): Promise<void>
```

**Description**: Creates a data source record for external URLs

#### Create Data Source (Generic)
```typescript
DataSourcesAPI.create({
  name: string,
  path: string,
  projectId: string,
  isLink: boolean,
  addedByAi?: boolean
}): Promise<void>
```

**Description**: Generic method for creating data sources (used by AI and manual creation)

#### Delete Data Source
```typescript
DataSourcesAPI.delete(id: string): Promise<void>
```

**Description**: Deletes a data source and decrements project count

#### Update Data Source Name
```typescript
DataSourcesAPI.updateName(id: string, name: string): Promise<void>
```

**Description**: Updates the display name of a data source

## Messages API

### Interface Definition

```typescript
interface Message {
  id: string;                    // UUID primary key
  message: string;              // Message content
  project_id: string;          // Foreign key to projects
  created_at: string;          // ISO timestamp
  from_user: boolean;          // User message vs AI response
}
```

### API Methods

#### Get All Messages
```typescript
MessageAPI.getAll(projectId: string): Promise<Message[]>
```

**Description**: Retrieves all messages for a project conversation, ordered chronologically

**SQL Query**:
```sql
SELECT * FROM messages 
WHERE project_id = $1 
ORDER BY created_at ASC;
```

#### Get Message by ID
```typescript
MessageAPI.getById(messageId: string): Promise<Message | null>
```

#### Create Message
```typescript
MessageAPI.create(message: Omit<Message, "id" | "created_at">): Promise<Message>
```

**Description**: Creates a new message in the conversation

**Usage Examples**:
```typescript
// User message
await MessageAPI.create({
  message: "Create a sales dashboard",
  project_id: "project-123",
  from_user: true
});

// AI response
await MessageAPI.create({
  message: "I've created a sales dashboard with 3 widgets",
  project_id: "project-123",
  from_user: false
});
```

#### Update Message
```typescript
MessageAPI.update(
  messageId: string, 
  updates: Partial<Omit<Message, "id" | "created_at">>
): Promise<Message>
```

#### Delete Message
```typescript
MessageAPI.delete(messageId: string): Promise<void>
```

#### Get Messages by Conversation
```typescript
MessageAPI.getByConversation(conversationId: string): Promise<Message[]>
```

**Note**: Currently uses `project_id` as conversation identifier

## Project Shares API

### Interface Definition

```typescript
interface ProjectShare {
  id: string;                    // UUID primary key
  project_id: string;          // Foreign key to projects
  share_token: string;         // Unique share token (12 characters)
  permission: string;          // Permission level ("view")
  created_at: string;          // ISO timestamp
}
```

### API Methods

#### Create Share Token
```typescript
ProjectSharesAPI.create(projectId: string): Promise<string>
```

**Description**: Creates a shareable token for a project (or returns existing token)

**Token Generation**:
```typescript
import { nanoid } from "nanoid";
const share_token = nanoid(12);  // Generates 12-character token
```

**SQL Query**:
```sql
-- Check for existing share
SELECT share_token FROM project_shares WHERE project_id = $1;

-- Create new share if none exists
INSERT INTO project_shares (project_id, share_token, permission)
VALUES ($1, $2, 'view')
RETURNING share_token;
```

#### Get Project from Token
```typescript
ProjectSharesAPI.getProjectIdFromToken(token: string): Promise<string | null>
```

**Description**: Resolves a share token to a project ID

**SQL Query**:
```sql
SELECT project_id FROM project_shares 
WHERE share_token = $1;
```

#### Revoke Share
```typescript
ProjectSharesAPI.revoke(projectId: string): Promise<void>
```

**Description**: Removes all share tokens for a project

**SQL Query**:
```sql
DELETE FROM project_shares WHERE project_id = $1;
```

## Error Handling and Response Formats

### Standard Error Handling Pattern

All API methods follow a consistent error handling pattern:

```typescript
async apiMethod(): Promise<ReturnType> {
  try {
    const { data, error } = await supabase
      .from("table")
      .operation();

    if (error) throw error;
    return data as ReturnType;
  } catch (error) {
    console.error("Operation failed:", error);
    throw error;  // Re-throw for caller handling
  }
}
```

### Common Error Types

#### Authentication Errors
```typescript
// 401 Unauthorized
{
  message: "JWT expired",
  code: "PGRST301"
}
```

#### Validation Errors
```typescript
// 400 Bad Request
{
  message: "new row violates row-level security policy",
  code: "42501"
}
```

#### Not Found Errors
```typescript
// 404 Not Found
{
  message: "No rows found",
  code: "PGRST116"
}
```

#### Constraint Violations
```typescript
// 409 Conflict
{
  message: "duplicate key value violates unique constraint",
  code: "23505"
}
```

### Error Handling Best Practices

```typescript
// Graceful error handling with user feedback
try {
  const project = await API.projects.create(name, description);
  showSnackbar("Project created successfully", "success");
} catch (error: any) {
  const message = error?.message || "";
  const errorMessage = message.includes("duplicate") 
    ? "A project with this name already exists."
    : "Unexpected error. Please try again.";
  showSnackbar(errorMessage, "error");
}
```

## Performance Optimization

### Query Optimization

#### Selective Field Retrieval
```typescript
// Only select needed fields
const { data } = await supabase
  .from("projects")
  .select("id, name, description, sources_number, widgets_number, created_at")
  .eq("user_id", user_id);
```

#### Proper Indexing
```sql
-- Optimized indexes for common queries
CREATE INDEX idx_widgets_project_position ON widgets(project_id, position);
CREATE INDEX idx_messages_project_created ON messages(project_id, created_at);
CREATE INDEX idx_datasources_project ON datasources(project_id);
```

#### Batch Operations
```typescript
// Bulk position updates using database functions
await WidgetsAPI.updatePositions([
  { id: "widget-1", position: 0 },
  { id: "widget-2", position: 1 },
  { id: "widget-3", position: 2 }
]);
```

### Caching Strategy

#### Client-Side Caching
```typescript
// React Query for API response caching
const { data: projects, isLoading } = useQuery(
  ['projects'],
  () => API.projects.getAll(),
  {
    staleTime: 5 * 60 * 1000,  // 5 minutes
    cacheTime: 10 * 60 * 1000  // 10 minutes
  }
);
```

#### Optimistic Updates
```typescript
// Update UI immediately, rollback on error
const updateProject = useMutation(
  (updates) => API.projects.update(id, updates.name, updates.description),
  {
    onMutate: async (updates) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries(['projects']);
      
      // Snapshot previous value
      const previousProjects = queryClient.getQueryData(['projects']);
      
      // Optimistically update
      queryClient.setQueryData(['projects'], (old) => 
        old.map(p => p.id === id ? { ...p, ...updates } : p)
      );
      
      return { previousProjects };
    },
    onError: (err, updates, context) => {
      // Rollback on error
      queryClient.setQueryData(['projects'], context.previousProjects);
    }
  }
);
```

## Real-time Features

### Supabase Realtime Subscriptions

```typescript
// Subscribe to project changes
const subscribeToProjectChanges = (projectId: string) => {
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

### Real-time Use Cases

- **Widget Updates**: Live synchronization of widget changes across users
- **Chat Messages**: Real-time conversation updates
- **Project Sharing**: Instant sharing notifications
- **Data Source Changes**: Live data source modifications

## API Testing and Validation

### Unit Testing Example

```typescript
import { describe, it, expect, beforeEach } from 'vitest';
import { API } from '../api/api';

describe('ProjectsAPI', () => {
  beforeEach(async () => {
    // Setup test data
    await setupTestDatabase();
  });

  it('should create a project successfully', async () => {
    const project = await API.projects.create('Test Project', 'Description');
    
    expect(project.name).toBe('Test Project');
    expect(project.description).toBe('Description');
    expect(project.id).toBeDefined();
    expect(project.sources_number).toBe(0);
    expect(project.widgets_number).toBe(0);
  });

  it('should handle duplicate project names', async () => {
    await API.projects.create('Duplicate', 'First');
    
    await expect(
      API.projects.create('Duplicate', 'Second')
    ).rejects.toThrow('duplicate key value');
  });
});
```

### Integration Testing

```typescript
describe('Widget-Project Integration', () => {
  it('should update project widget count when creating widget', async () => {
    const project = await API.projects.create('Test', 'Description');
    
    await API.widgets.create({
      name: 'Test Widget',
      data: { type: 'KPI', value: 100 },
      widget_type: 'KPI',
      position: 0,
      project_id: project.id
    });
    
    const updatedProject = await API.projects.getById(project.id);
    expect(updatedProject.widgets_number).toBe(1);
  });
});
```

## Reference Files

- **API Entry Point**: #[[file:client/src/app/api/api.ts]]
- **Projects API**: #[[file:client/src/app/api/projects.ts]]
- **Widgets API**: #[[file:client/src/app/api/widgets.ts]]
- **Data Sources API**: #[[file:client/src/app/api/dataSources.ts]]
- **Messages API**: #[[file:client/src/app/api/messages.ts]]
- **Project Shares API**: #[[file:client/src/app/api/projectShares.ts]]
- **Supabase Client**: #[[file:client/src/supabase-client.ts]]
- **Type Definitions**: #[[file:client/src/types/project.ts]], #[[file:client/src/types/widget.ts]], #[[file:client/src/types/dataSource.ts]], #[[file:client/src/types/message.ts]]
- **Backend Architecture**: #[[file:.kiro/steering/backend-architecture.md]]
- **Frontend Architecture**: #[[file:.kiro/steering/frontend-architecture.md]]