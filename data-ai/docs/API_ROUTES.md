# Project Management API Routes

This document describes the API routes implemented for project management and sharing functionality.

## API Response Utilities

The project uses standardized API response utilities located in `lib/api-response.ts` to ensure consistent error handling and response formatting across all API routes.

### APIError Class

Custom error class for API-specific errors with status codes:

```typescript
export class APIError extends Error {
  constructor(message: string, public status: number, public code?: string);
}
```

### Response Utilities

- `createErrorResponse(error: unknown, status?: number)` - Creates standardized error responses with logging
- `createSuccessResponse<T>(data: T, status?: number)` - Creates standardized success responses
- `validateRequiredFields(body: any, requiredFields: string[])` - Validates required fields in request bodies

### Error Response Format

All API errors follow this standardized format:

```json
{
  "error": "Error message",
  "status": 400,
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## Authentication

All API routes (except shared project access) require authentication via NextAuth.js. The user must be signed in with Google OAuth.

## Rate Limiting

All API endpoints implement rate limiting to prevent abuse and ensure fair usage. Rate limits are applied per user and endpoint type.

### Rate Limit Configuration

Different endpoint types have different rate limits:

- **AI Endpoints** (`/api/ai/*`): 10 requests per minute
- **Heavy AI Operations** (f1 mode with web search): 5 requests per minute
- **Light AI Operations** (l1 mode): 20 requests per minute
- **General API Endpoints**: 100 requests per minute
- **File Upload Endpoints**: 5 requests per minute

### Rate Limit Headers

All responses include rate limiting headers:

```http
X-RateLimit-Limit: 10
X-RateLimit-Remaining: 8
X-RateLimit-Reset: 1640995200
```

### Rate Limit Exceeded Response

When rate limits are exceeded, the API returns a `429 Too Many Requests` status with retry information:

```json
{
  "error": "Rate limit exceeded",
  "retryAfter": 45,
  "resetTime": 1640995200000
}
```

### Rate Limiting Implementation

The rate limiting system uses an in-memory store with automatic cleanup of expired entries. Rate limits are enforced using the `RateLimiter` class in `lib/rate-limit.ts`.

**Key Features:**

- Per-user, per-endpoint rate limiting
- Configurable time windows and request limits
- Automatic cleanup of expired rate limit entries
- Graceful fallback if rate limiting fails
- Comprehensive statistics and monitoring

## Project Management Routes

### GET /api/projects

Get all projects for the authenticated user.

**Response:**

```json
[
  {
    "id": "project-id",
    "name": "Project Name",
    "description": "Project description",
    "userId": "user-id",
    "sourcesCount": 0,
    "widgetsCount": 0,
    "theme": "default",
    "sharedWith": [],
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z",
    "_count": {
      "widgets": 0,
      "dataSources": 0
    }
  }
]
```

### POST /api/projects

Create a new project.

**Request Body:**

```json
{
  "name": "Project Name",
  "description": "Optional project description"
}
```

**Response:** Returns the created project object (201 status).

### GET /api/projects/[id]

Get a specific project by ID (user must own the project).

**Response:** Returns the project object with widgets, dataSources, and messages included.

### PUT /api/projects/[id]

Update a specific project.

**Request Body:**

```json
{
  "name": "Updated Project Name",
  "description": "Updated description",
  "theme": "dark"
}
```

**Response:** Returns the updated project object.

### DELETE /api/projects/[id]

Delete a specific project.

**Response:**

```json
{
  "message": "Project deleted successfully"
}
```

## Project Sharing Routes

### GET /api/projects/[id]/share

Get sharing information for a project.

**Response:**

```json
{
  "isShared": true,
  "shareToken": "unique-share-token",
  "permission": "view",
  "expiresAt": "2024-12-31T23:59:59.000Z",
  "shareUrl": "https://example.com/shared/unique-share-token",
  "isValid": true
}
```

### POST /api/projects/[id]/share

Create or update project sharing settings.

**Request Body:**

```json
{
  "permission": "view",
  "expiresAt": "2024-12-31T23:59:59.000Z"
}
```

**Response:** Returns sharing information with the share URL.

### DELETE /api/projects/[id]/share

Disable project sharing.

**Response:**

```json
{
  "message": "Project sharing disabled successfully",
  "isShared": false
}
```

### POST /api/projects/[id]/share/regenerate

Regenerate the share token for a project.

**Response:** Returns new sharing information with the updated token.

## Data Source Management Routes

### GET /api/projects/[id]/datasources

Get all data sources for a specific project.

**Authentication:** Required (user must own the project)

**Response:**

```json
[
  {
    "id": "datasource-id",
    "name": "Data Source Name",
    "type": "link",
    "path": "https://example.com/data.csv",
    "projectId": "project-id",
    "addedByAI": false,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
]
```

### POST /api/projects/[id]/datasources

Create a new link-based data source for a project.

**Authentication:** Required (user must own the project)

**Request Body:**

```json
{
  "name": "Data Source Name",
  "url": "https://example.com/data.csv",
  "addedByAI": false
}
```

**Validation Rules:**

- `name`: Required, cannot be empty
- `url`: Required, must be a valid URL format
- `addedByAI`: Optional, defaults to false
- URL must be unique within the project (409 error if duplicate)

**Response:** Returns the created data source object (201 status).

**Error Cases:**

- `400` - Invalid URL format or missing required fields
- `404` - Project not found or user doesn't own project
- `409` - Data source with this URL already exists in the project

## File Upload Routes

### POST /api/upload

Upload a file to Google Cloud Storage and create a data source record.

**Authentication:** Required

**Request:** Multipart form data with the following fields:

- `file`: The file to upload (required)
- `projectId`: ID of the project to associate the file with (required)
- `name`: Optional custom name for the data source (defaults to filename)

**File Validation:**

- Maximum file size: 50MB
- Allowed file types: text/plain, text/csv, application/json, application/pdf, Excel files, images (JPEG, PNG, GIF, WebP)
- Maximum filename length: 255 characters

**Response:**

```json
{
  "dataSource": {
    "id": "datasource-id",
    "name": "uploaded-file.csv",
    "type": "file",
    "path": "user-id/project-id/unique-filename.csv",
    "projectId": "project-id",
    "addedByAI": false,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  },
  "filename": "user-id/project-id/unique-filename.csv",
  "publicUrl": "https://storage.googleapis.com/bucket-name/user-id/project-id/unique-filename.csv",
  "message": "File uploaded successfully"
}
```

**Error Cases:**

- `400` - No file provided, invalid file type, file too large, or missing project ID
- `404` - Project not found or user doesn't own project
- `500` - File upload or storage error

## Widget Management Routes

### GET /api/projects/[id]/widgets

Get all widgets for a specific project.

**Authentication:** Required (user must own the project)

**Response:**

```json
[
  {
    "id": "widget-id",
    "name": "Sales Chart",
    "type": "line-chart",
    "data": {
      "title": "Monthly Sales",
      "xAxis": ["Jan", "Feb", "Mar"],
      "series": [
        {
          "name": "Sales",
          "data": [100, 200, 150]
        }
      ]
    },
    "position": {
      "x": 0,
      "y": 0,
      "w": 6,
      "h": 4
    },
    "projectId": "project-id",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
]
```

### POST /api/projects/[id]/widgets

Create a new widget for a project.

**Authentication:** Required (user must own the project)

**Request Body:**

```json
{
  "name": "Sales Chart",
  "type": "line-chart",
  "data": {
    "title": "Monthly Sales",
    "xAxis": ["Jan", "Feb", "Mar"],
    "series": [
      {
        "name": "Sales",
        "data": [100, 200, 150]
      }
    ]
  },
  "position": {
    "x": 0,
    "y": 0,
    "w": 6,
    "h": 4
  }
}
```

**Validation:**

- Widget data is validated against type-specific schemas using Zod
- Position is optional (auto-calculated if not provided)
- Supports 21+ widget types with specific data structures

**Response:** Returns the created widget object (201 status).

### PUT /api/projects/[id]/widgets

Bulk update widget positions (for drag-and-drop functionality).

**Authentication:** Required (user must own the project)

**Request Body:**

```json
{
  "updates": [
    {
      "id": "widget-id-1",
      "position": {
        "x": 0,
        "y": 0,
        "w": 6,
        "h": 4
      }
    },
    {
      "id": "widget-id-2",
      "position": {
        "x": 6,
        "y": 0,
        "w": 6,
        "h": 4
      }
    }
  ]
}
```

**Response:**

```json
{
  "message": "Widget positions updated successfully",
  "updatedCount": 2
}
```

### GET /api/projects/[id]/widgets/[widgetId]

Get a specific widget by ID.

**Authentication:** Required (user must own the project)

**Response:** Returns the widget object.

### PUT /api/projects/[id]/widgets/[widgetId]

Update a specific widget.

**Authentication:** Required (user must own the project)

**Request Body:** Partial widget object with fields to update:

```json
{
  "name": "Updated Chart Name",
  "data": {
    "title": "Updated Title",
    "xAxis": ["Q1", "Q2", "Q3", "Q4"],
    "series": [
      {
        "name": "Revenue",
        "data": [1000, 1200, 1100, 1300]
      }
    ]
  }
}
```

**Response:** Returns the updated widget object.

### DELETE /api/projects/[id]/widgets/[widgetId]

Delete a specific widget.

**Authentication:** Required (user must own the project)

**Response:**

```json
{
  "message": "Widget deleted successfully"
}
```

**Note:** After deletion, remaining widgets are automatically reordered to maintain sequential positions.

## Message Management Routes (Chat History)

### GET /api/projects/[id]/messages

Get all messages for a project's chat history.

**Authentication:** Required (user must own the project)

**Response:**

```json
[
  {
    "id": "message-id",
    "content": "Create a sales chart showing monthly revenue",
    "fromUser": true,
    "projectId": "project-id",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  },
  {
    "id": "message-id-2",
    "content": "I've created a line chart showing your monthly sales data. The chart displays revenue trends over the past 12 months.",
    "fromUser": false,
    "projectId": "project-id",
    "createdAt": "2024-01-01T00:01:00.000Z",
    "updatedAt": "2024-01-01T00:01:00.000Z"
  }
]
```

### POST /api/projects/[id]/messages

Create a new message in the project's chat.

**Authentication:** Required (user must own the project)

**Request Body:**

```json
{
  "content": "Create a pie chart showing product categories",
  "fromUser": true
}
```

**Validation Rules:**

- `content`: Required, non-empty string after trimming
- `fromUser`: Required boolean (true for user messages, false for AI responses)

**Response:** Returns the created message object (201 status).

**Error Cases:**

- `400` - Missing required fields, invalid data types, or empty content
- `404` - Project not found or user doesn't own project

### GET /api/upload

Get upload configuration and file limits.

**Authentication:** Required

**Response:**

```json
{
  "maxFileSize": 52428800,
  "allowedTypes": [
    "text/plain",
    "text/csv",
    "application/json",
    "application/pdf",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "image/jpeg",
    "image/png",
    "image/gif",
    "image/webp"
  ],
  "maxFilenameLength": 255
}
```

## Shared Project Access

### GET /api/shared/[token]

Access a shared project by its share token (no authentication required).

**Response:**

```json
{
  "project": {
    // Full project object with widgets, dataSources, messages, and user info
  },
  "shareInfo": {
    "permission": "view",
    "expiresAt": "2024-12-31T23:59:59.000Z",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "isReadonly": true
  }
}
```

## Error Responses

All API routes use the standardized `createErrorResponse()` utility to return consistent error responses with automatic logging:

```json
{
  "error": "Error message",
  "status": 400,
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

Common HTTP status codes:

- `400` - Bad Request (validation errors)
- `401` - Unauthorized (not authenticated)
- `404` - Not Found (resource doesn't exist)
- `410` - Gone (shared link expired)
- `500` - Internal Server Error

### Error Handling Best Practices

- Use `APIError` class for throwing API-specific errors with status codes
- Use `createErrorResponse()` for consistent error formatting and logging
- Use `validateRequiredFields()` for request body validation
- All errors are automatically logged with context information

## Validation Rules

### Project Name

- Required
- Cannot be empty after trimming
- Maximum 100 characters

### Project Description

- Optional
- Maximum 500 characters

### Share Permission

- Must be either "view" or "edit"
- Defaults to "view"

### Share Expiration

- Must be a valid future date
- Optional (no expiration if not provided)

## API Utility Usage Examples

### Using API Response Utilities in Route Handlers

```typescript
import {
  createErrorResponse,
  createSuccessResponse,
  validateRequiredFields,
  APIError,
} from "@/lib/api-response";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Validate required fields
    const validationError = validateRequiredFields(body, ["name"]);
    if (validationError) {
      return createErrorResponse(validationError, 400);
    }

    // Business logic that might throw APIError
    if (someCondition) {
      throw new APIError("Custom error message", 422, "VALIDATION_FAILED");
    }

    const result = await someOperation(body);
    return createSuccessResponse(result, 201);
  } catch (error) {
    // APIError instances will use their status code
    if (error instanceof APIError) {
      return createErrorResponse(error, error.status);
    }
    // Other errors default to 500
    return createErrorResponse(error);
  }
}
```

### Error Handling with Custom Status Codes

```typescript
// Throwing specific API errors
throw new APIError("Project not found", 404, "PROJECT_NOT_FOUND");
throw new APIError("Insufficient permissions", 403, "FORBIDDEN");

// The error response will automatically include the status and timestamp
```

## Client Usage Examples

### Creating a Project

```javascript
const response = await fetch("/api/projects", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    name: "My New Project",
    description: "A project for data analysis",
  }),
});

const project = await response.json();
```

### Enabling Project Sharing

```javascript
const response = await fetch(`/api/projects/${projectId}/share`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    permission: "view",
    expiresAt: "2024-12-31T23:59:59.000Z",
  }),
});

const shareInfo = await response.json();
console.log("Share URL:", shareInfo.shareUrl);
```

### Accessing a Shared Project

```javascript
const response = await fetch(`/api/shared/${shareToken}`);
const { project, shareInfo } = await response.json();

if (shareInfo.isReadonly) {
  // Display project in read-only mode
}
```

### Managing Data Sources

```javascript
// Get all data sources for a project
const response = await fetch(`/api/projects/${projectId}/datasources`);
const dataSources = await response.json();

// Create a new link-based data source
const createResponse = await fetch(`/api/projects/${projectId}/datasources`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    name: "Sales Data",
    url: "https://example.com/sales-data.csv",
    addedByAI: false,
  }),
});

const newDataSource = await createResponse.json();
```

### File Upload

```javascript
// Get upload configuration
const configResponse = await fetch("/api/upload");
const uploadConfig = await configResponse.json();
console.log("Max file size:", uploadConfig.maxFileSize);

// Upload a file
const formData = new FormData();
formData.append("file", fileInput.files[0]);
formData.append("projectId", projectId);
formData.append("name", "Custom Data Source Name"); // Optional

const uploadResponse = await fetch("/api/upload", {
  method: "POST",
  body: formData,
});

const uploadResult = await uploadResponse.json();
console.log("Uploaded file:", uploadResult.publicUrl);
console.log("Created data source:", uploadResult.dataSource);
```

### Widget Management

```javascript
// Get all widgets for a project
const widgetsResponse = await fetch(`/api/projects/${projectId}/widgets`);
const widgets = await widgetsResponse.json();

// Create a new widget
const createWidgetResponse = await fetch(`/api/projects/${projectId}/widgets`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    name: "Sales Chart",
    type: "line-chart",
    data: {
      title: "Monthly Sales",
      xAxis: ["Jan", "Feb", "Mar"],
      series: [
        {
          name: "Sales",
          data: [100, 200, 150],
        },
      ],
    },
    position: {
      x: 0,
      y: 0,
      w: 6,
      h: 4,
    },
  }),
});

const newWidget = await createWidgetResponse.json();

// Update widget positions (drag-and-drop)
const updatePositionsResponse = await fetch(
  `/api/projects/${projectId}/widgets`,
  {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      updates: [
        {
          id: "widget-id-1",
          position: { x: 0, y: 0, w: 6, h: 4 },
        },
        {
          id: "widget-id-2",
          position: { x: 6, y: 0, w: 6, h: 4 },
        },
      ],
    }),
  }
);

// Update a specific widget
const updateWidgetResponse = await fetch(
  `/api/projects/${projectId}/widgets/${widgetId}`,
  {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: "Updated Chart Name",
      data: {
        title: "Updated Title",
        series: [{ name: "Revenue", data: [1000, 1200, 1100] }],
      },
    }),
  }
);

// Delete a widget
const deleteResponse = await fetch(
  `/api/projects/${projectId}/widgets/${widgetId}`,
  {
    method: "DELETE",
  }
);
```

### Chat Message Management

```javascript
// Get chat history for a project
const messagesResponse = await fetch(`/api/projects/${projectId}/messages`);
const messages = await messagesResponse.json();

// Send a user message
const userMessageResponse = await fetch(`/api/projects/${projectId}/messages`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    content: "Create a pie chart showing product categories",
    fromUser: true,
  }),
});

const userMessage = await userMessageResponse.json();

// Add an AI response message
const aiMessageResponse = await fetch(`/api/projects/${projectId}/messages`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    content:
      "I've created a pie chart showing your product categories with the latest data.",
    fromUser: false,
  }),
});

const aiMessage = await aiMessageResponse.json();
```
