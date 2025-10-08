---
inclusion: fileMatch
fileMatchPattern: "server/**/*"
---

# Backend Development Conventions

## Supabase Architecture
- Use PostgreSQL 17 with Row Level Security (RLS)
- Edge Functions with Deno runtime for serverless compute
- Real-time subscriptions for live collaboration
- Automatic API generation from database schema

## Database Design Principles
- Use UUIDs for primary keys
- Implement proper foreign key relationships
- Enable RLS policies for data isolation
- Use meaningful table and column names

## Edge Functions Structure
```
server/supabase/functions/
├── _shared/               # Shared utilities and types
│   ├── perplexityService.ts
│   └── types.ts
└── call-perplexity/       # AI integration endpoint
    └── index.ts
```

## API Conventions
- Use RESTful patterns through Supabase auto-generated API
- Implement proper error handling with meaningful messages
- Use TypeScript for type safety across client-server boundary
- Follow consistent response formats

## Authentication & Security
- JWT-based authentication via Supabase Auth
- Row Level Security for data isolation
- Environment variables for sensitive configuration
- CORS configuration for cross-origin requests

## Real-time Features
- WebSocket subscriptions for live updates
- Project-scoped channels for collaboration
- Efficient payload management to minimize bandwidth
- Graceful handling of connection failures

## AI Integration Patterns
- Four operational modes: f1 (full), l1 (lightweight), r1 (refresh), r2 (refine)
- Context-aware prompt engineering
- Structured JSON response validation
- Error handling with fallback strategies

## Performance Optimization
- Database indexing for common query patterns
- Connection pooling for efficient resource usage
- Caching strategies for frequently accessed data
- Optimized Edge Function cold starts

## Reference Files
- Database Configuration: #[[file:server/supabase/config.toml]]
- AI Service: #[[file:server/supabase/functions/_shared/perplexityService.ts]]
- Type Definitions: #[[file:server/supabase/functions/_shared/types.ts]]