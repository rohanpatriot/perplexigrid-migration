# Data Sources and Messages API Documentation

This document describes the API routes for managing data sources and messages in the PerplexiGrid migration project.

## Data Sources API

### Base Endpoint: `/api/projects/[id]/datasources`

#### GET `/api/projects/[id]/datasources`
Get all data sources for a project.

**Authentication:** Required
**Parameters:**
- `id` (path): Project ID

**Response:**
```json
[
  {
    "id": "string",
    "projectId": "string",
    "name": "string",
    "path": "string",
    "isLink": boolean,
    "addedByAI": boolean,
    "createdAt": "string",
    "updatedAt": "string"
  }
]
```

#### POST `/api/projects/[id]/datasources`
Create a new link-based data source.

**Authentication:** Required
**Parameters:**
- `id` (path): Project ID

**Request Body:**
```json
{
  "name": "string",
  "url": "string",
  "addedByAI": boolean (optional, defaults to false)
}
```

**Response:**
```json
{
  "id": "string",
  "projectId": "string",
  "name": "string",
  "path": "string",
  "isLink": true,
  "addedByAI": boolean,
  "createdAt": "string",
  "updatedAt": "string"
}
```

### Individual Data Source: `/api/projects/[id]/datasources/[dataSourceId]`

#### GET `/api/projects/[id]/datasources/[dataSourceId]`
Get a specific data source.

**Authentication:** Required
**Parameters:**
- `id` (path): Project ID
- `dataSourceId` (path): Data Source ID

#### PUT `/api/projects/[id]/datasources/[dataSourceId]`
Update a data source (currently only name updates).

**Authentication:** Required
**Request Body:**
```json
{
  "name": "string"
}
```

#### DELETE `/api/projects/[id]/datasources/[dataSourceId]`
Delete a data source.

**Authentication:** Required
**Note:** For file-based data sources, this will also clean up the file from Google Cloud Storage.

### Data Source Utilities

#### GET `/api/projects/[id]/datasources/stats`
Get data source statistics for a project.

**Response:**
```json
{
  "total": number,
  "files": number,
  "links": number,
  "aiDiscovered": number,
  "userAdded": number
}
```

#### GET `/api/projects/[id]/datasources/ai-discovered`
Get AI-discovered data sources for a project.

#### GET `/api/projects/[id]/datasources/user-added`
Get user-added data sources for a project.

## Messages API

### Base Endpoint: `/api/projects/[id]/messages`

#### GET `/api/projects/[id]/messages`
Get all messages for a project (chat history).

**Authentication:** Required
**Parameters:**
- `id` (path): Project ID

**Response:**
```json
[
  {
    "id": "string",
    "projectId": "string",
    "content": "string",
    "fromUser": boolean,
    "createdAt": "string"
  }
]
```

#### POST `/api/projects/[id]/messages`
Create a new message in the chat.

**Authentication:** Required
**Request Body:**
```json
{
  "content": "string",
  "fromUser": boolean
}
```

**Response:**
```json
{
  "id": "string",
  "projectId": "string",
  "content": "string",
  "fromUser": boolean,
  "createdAt": "string"
}
```

### Individual Message: `/api/projects/[id]/messages/[messageId]`

#### GET `/api/projects/[id]/messages/[messageId]`
Get a specific message.

**Authentication:** Required

#### DELETE `/api/projects/[id]/messages/[messageId]`
Delete a specific message.

**Authentication:** Required

## File Upload API

### Endpoint: `/api/upload`

#### POST `/api/upload`
Upload a file to Google Cloud Storage and create a data source record.

**Authentication:** Required
**Content-Type:** `multipart/form-data`

**Form Data:**
- `file`: File to upload
- `projectId`: Project ID
- `name` (optional): Custom name for the data source

**Response:**
```json
{
  "dataSource": {
    "id": "string",
    "projectId": "string",
    "name": "string",
    "path": "string",
    "isLink": false,
    "addedByAI": false,
    "createdAt": "string",
    "updatedAt": "string"
  },
  "filename": "string",
  "publicUrl": "string",
  "message": "File uploaded successfully"
}
```

#### GET `/api/upload`
Get upload configuration and limits.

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

## Error Responses

All endpoints return standardized error responses:

```json
{
  "error": "string",
  "status": number,
  "timestamp": "string"
}
```

Common HTTP status codes:
- `400`: Bad Request (validation errors, missing fields)
- `401`: Unauthorized (authentication required)
- `404`: Not Found (project, data source, or message not found)
- `409`: Conflict (duplicate data source URL)
- `500`: Internal Server Error

## Authentication

All API routes require authentication via NextAuth.js session. The session must contain a valid user ID.

## File Upload Constraints

- Maximum file size: 50MB
- Allowed file types: text, CSV, JSON, PDF, Excel, images (JPEG, PNG, GIF, WebP)
- Maximum filename length: 255 characters
- Files are organized by user ID and project ID in Google Cloud Storage

## Google Cloud Storage Integration

Files are stored in Google Cloud Storage with the following structure:
```
bucket/
├── userId1/
│   ├── projectId1/
│   │   ├── timestamp_filename1.ext
│   │   └── timestamp_filename2.ext
│   └── projectId2/
│       └── timestamp_filename3.ext
└── userId2/
    └── projectId3/
        └── timestamp_filename4.ext
```

Each file includes metadata:
- `originalName`: Original filename
- `uploadedBy`: User ID who uploaded the file
- `projectId`: Project the file belongs to
- `uploadedAt`: Upload timestamp

## Data Source Types

1. **File-based Data Sources** (`isLink: false`):
   - Created via file upload
   - `path` contains Google Cloud Storage filename
   - Files are automatically cleaned up when data source is deleted

2. **Link-based Data Sources** (`isLink: true`):
   - Created via URL submission
   - `path` contains the URL
   - No file cleanup required

3. **AI-discovered Data Sources** (`addedByAI: true`):
   - Created automatically by AI during dashboard generation
   - Can be either file-based or link-based
   - Marked for user awareness

## Integration with Original PerplexiGrid

This API maintains compatibility with the original PerplexiGrid data structures:
- Data source schema matches original `datasources` table
- Message schema matches original `messages` table
- File upload patterns follow original Supabase Storage approach
- Project count updates are preserved for consistency