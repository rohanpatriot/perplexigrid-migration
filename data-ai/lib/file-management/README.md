# File Management System

This comprehensive file management system provides utilities for file cleanup, access control, usage tracking, and automated maintenance operations. It's designed to handle file lifecycle management for the PerplexiGrid migration project.

## Overview

The file management system consists of several key components:

- **File Cleanup Service**: Handles file deletion, orphaned file detection, and cleanup operations
- **Access Control Service**: Manages file permissions, access validation, and security
- **Usage Tracking Service**: Tracks file access patterns and provides analytics
- **Scheduled Cleanup Service**: Automated maintenance operations for system health

## Requirements Addressed

This implementation addresses the following requirements:

- **5.4**: File access control and permissions checking
- **5.5**: File usage tracking and cleanup scheduling

## Architecture

```
lib/file-management/
├── index.ts                 # Main entry point and unified service
├── cleanup.ts              # File deletion and cleanup utilities
├── access-control.ts       # Permission validation and security
├── usage-tracking.ts       # Analytics and usage patterns
├── scheduled-cleanup.ts    # Automated maintenance operations
└── README.md              # This documentation
```

## Core Services

### FileCleanupService

Handles file deletion and cleanup operations:

```typescript
import { FileCleanupService } from "@/lib/file-management";

// Delete a data source with file cleanup
const result = await FileCleanupService.deleteDataSourceWithFile(
  dataSourceId,
  userId
);

// Find orphaned files for a user
const { orphanedFiles, totalSize } =
  await FileCleanupService.findOrphanedFilesForUser(userId);

// Clean up orphaned files
const cleanup = await FileCleanupService.cleanupOrphanedFilesForUser(userId);

// Get file usage statistics
const stats = await FileCleanupService.getUserFileUsageStats(userId);
```

### FileAccessControlService

Manages file permissions and access control:

```typescript
import { FileAccessControlService } from "@/lib/file-management";

// Validate file access permissions
const access = await FileAccessControlService.validateFileAccess(
  filePath,
  userId,
  "read"
);

// Generate secure file URL
const urlResult = await FileAccessControlService.generateSecureFileUrl(
  filePath,
  userId,
  60 // expires in 60 minutes
);

// Validate upload permissions
const uploadCheck = await FileAccessControlService.validateUploadPermissions(
  projectId,
  userId,
  fileSize,
  fileName
);
```

### FileUsageTrackingService

Tracks file usage and provides analytics:

```typescript
import { FileUsageTrackingService } from "@/lib/file-management";

// Track file access
await FileUsageTrackingService.trackFileAccess(filePath, userId, "view", {
  userAgent,
  ipAddress,
  projectId,
});

// Get file usage statistics
const stats = await FileUsageTrackingService.getFileUsageStats(
  filePath,
  userId
);

// Get user analytics
const analytics = await FileUsageTrackingService.getUserFileUsageAnalytics(
  userId,
  { includeRecommendations: true }
);
```

### ScheduledFileCleanupService

Automated maintenance operations:

```typescript
import { ScheduledFileCleanupService } from "@/lib/file-management";

// Run system-wide cleanup
const result = await ScheduledFileCleanupService.runSystemWideCleanup({
  dryRun: false,
  maxAgeMonths: 12,
  batchSize: 10,
});

// Clean up inactive users
const inactiveCleanup = await ScheduledFileCleanupService.cleanupInactiveUsers({
  inactiveMonths: 6,
});

// Generate health report
const report = await ScheduledFileCleanupService.generateSystemHealthReport();
```

## Unified Service Interface

The `FileManagementService` provides a unified interface combining all services:

```typescript
import { FileManagementService } from "@/lib/file-management";

// Secure file deletion with audit trail
const deleteResult = await FileManagementService.deleteFileSecurely(
  dataSourceId,
  userId,
  { reason: "User requested deletion" }
);

// Secure file access with tracking
const accessResult = await FileManagementService.accessFileSecurely(
  filePath,
  userId,
  "download",
  { projectId, sessionId }
);

// Comprehensive cleanup with reporting
const cleanupResult = await FileManagementService.performComprehensiveCleanup(
  userId,
  { dryRun: false, maxAgeMonths: 12 }
);

// File management dashboard data
const dashboard = await FileManagementService.getFileManagementDashboard(
  userId
);
```

## API Routes

The system exposes several API endpoints:

### File Management Dashboard

```
GET /api/file-management/dashboard
```

Returns comprehensive dashboard data including usage statistics, recommendations, and system health.

### File Cleanup

```
GET /api/file-management/cleanup    # Get cleanup recommendations
POST /api/file-management/cleanup   # Perform cleanup operation
```

### File Operations

```
GET /api/file-management/files                # List accessible files
GET /api/file-management/files/[id]          # Get secure file access URL
DELETE /api/file-management/files/[id]       # Delete file securely
```

## CLI Utility

A command-line utility is provided for administrative operations:

```bash
# System-wide cleanup (dry run)
npx tsx scripts/file-cleanup.ts system-cleanup --dry-run

# Clean up inactive users
npx tsx scripts/file-cleanup.ts inactive-cleanup --inactive-months 12

# Generate health report
npx tsx scripts/file-cleanup.ts health-report

# Check file system integrity
npx tsx scripts/file-cleanup.ts integrity-check --batch-size 20
```

## Security Features

### Access Control

- Project-based permissions (owners can read/write/delete, shared users can read)
- File path validation to prevent directory traversal
- User authentication and authorization checks
- Audit logging for all file operations

### File Validation

- MIME type validation and magic number checking
- File size limits and storage quotas
- Malicious content detection
- Executable file blocking

### Rate Limiting

- Upload rate limiting (5 uploads per minute)
- File access rate limiting (100 accesses per minute)
- Cleanup operation rate limiting (1 cleanup per 5 minutes)

## Storage Integration

### Google Cloud Storage

- Secure file upload with metadata
- Signed URL generation for temporary access
- File existence and metadata validation
- Batch operations for cleanup
- CORS configuration for web uploads

### Database Integration

- Prisma ORM for type-safe database operations
- Atomic transactions for data consistency
- Cascade deletion for related records
- Optimized queries with proper indexing

## Monitoring and Analytics

### Usage Tracking

- File access events with metadata
- Usage frequency analysis
- Stale file identification
- Storage usage statistics

### Health Monitoring

- File integrity validation
- Orphaned file detection
- Storage quota monitoring
- System health reporting

### Audit Logging

- Structured logging for all operations
- Security event tracking
- Performance metrics collection
- Error tracking and alerting

## Configuration

### Environment Variables

```bash
# Google Cloud Storage
GOOGLE_CLOUD_PROJECT_ID=your-project-id
GOOGLE_CLOUD_STORAGE_BUCKET=your-bucket-name
GOOGLE_CLOUD_KEY_FILE=path/to/service-account.json
# OR
GOOGLE_CLOUD_CREDENTIALS_BASE64=base64-encoded-credentials

# Database
DATABASE_URL=postgresql://...

# Authentication
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret
```

### Storage Limits

- Maximum file size: 50MB (configurable)
- Maximum storage per user: 1GB (configurable)
- Maximum files per project: 100 (configurable)
- File retention: 12 months for inactive files (configurable)

## Error Handling

The system implements comprehensive error handling:

- **Graceful degradation**: Operations continue even if non-critical components fail
- **Detailed error messages**: Clear, actionable error descriptions
- **Retry logic**: Automatic retries for transient failures
- **Fallback mechanisms**: Alternative approaches when primary methods fail

## Performance Considerations

### Optimization Strategies

- Batch operations for bulk file processing
- Lazy loading for large file lists
- Caching for frequently accessed metadata
- Parallel processing where safe

### Scalability Features

- Configurable batch sizes for large operations
- Execution time limits to prevent runaway processes
- Memory-efficient streaming for large files
- Database query optimization

## Testing

The system is designed to be testable with:

- **Unit tests**: Individual service method testing
- **Integration tests**: End-to-end workflow testing
- **Mock services**: Test doubles for external dependencies
- **Test utilities**: Helper functions for test data creation

## Future Enhancements

Potential improvements and extensions:

1. **Advanced Analytics**: Machine learning for usage pattern analysis
2. **Automated Archiving**: Move old files to cheaper storage tiers
3. **Content Indexing**: Full-text search capabilities
4. **Virus Scanning**: Integration with security scanning services
5. **Backup Integration**: Automated backup and restore capabilities
6. **Multi-tenant Support**: Enhanced isolation for enterprise deployments

## Troubleshooting

### Common Issues

1. **Storage Access Errors**

   - Check Google Cloud credentials and permissions
   - Verify bucket exists and is accessible
   - Ensure CORS configuration is correct

2. **Database Connection Issues**

   - Verify DATABASE_URL is correct
   - Check database server availability
   - Ensure Prisma client is generated

3. **Permission Denied Errors**

   - Verify user owns the project
   - Check file exists in database
   - Validate session authentication

4. **Rate Limiting**
   - Implement exponential backoff
   - Check rate limit headers
   - Consider increasing limits for heavy users

### Debugging

Enable debug logging by setting environment variables:

```bash
DEBUG=file-management:*
LOG_LEVEL=debug
```

### Health Checks

Use the health validation endpoint to check system status:

```typescript
const health = await FileManagementService.validateSystemHealth(userId);
console.log("System healthy:", health.healthy);
console.log("Issues:", health.issues);
```

## Contributing

When contributing to the file management system:

1. Follow TypeScript strict mode requirements
2. Add comprehensive error handling
3. Include JSDoc documentation
4. Write tests for new functionality
5. Update this README for significant changes
6. Consider security implications of changes
7. Test with various file types and sizes
8. Validate performance impact of changes

## License

This file management system is part of the PerplexiGrid migration project and follows the same licensing terms as the main project.
