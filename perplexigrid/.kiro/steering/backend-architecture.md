---
inclusion: always
---

# Backend Architecture Guidelines

## Supabase Platform Architecture

### Database Schema Design
```sql
-- Core entity relationships
USERS ||--o{ PROJECTS : owns
PROJECTS ||--o{ WIDGETS : contains
PROJECTS ||--o{ DATASOURCES : has
PROJECTS ||--o{ MESSAGES : stores
PROJECTS ||--o{ PROJECT_SHARES : shared_via
```

### Table Structures
```typescript
// Primary entities with UUID keys
interface Project {
  id: string;              // UUID primary key
  user_id: string;         // Foreign key to users
  name: string;
  description?: string;
  sources_number: number;  // Metadata counter
  widgets_number: number;  // Metadata counter
  theme: string;
  shared_with?: string[];  // Email array for sharing
  created_at: string;
}

interface Widget {
  id: string;              // UUID primary key
  project_id: string;      // Foreign key to projects
  name: string;
  data: JSON;              // Flexible widget data storage
  widget_type: string;     // Widget type classification
  position: number;        // Grid position ordering
  created_at: string;
}
```

## Row Level Security (RLS) Policies

### Data Isolation Patterns
```sql
-- Project-level access control
CREATE POLICY "Users can only access their own projects" 
ON projects FOR ALL 
USING (auth.uid() = user_id);

-- Widget access through project ownership
CREATE POLICY "Users can only access widgets from their projects" 
ON widgets FOR ALL 
USING (
  EXISTS (
    SELECT 1 FROM projects 
    WHERE projects.id = widgets.project_id 
    AND projects.user_id = auth.uid()
  )
);
```

## Edge Functions Architecture

### Function Structure
```
server/supabase/functions/
├── _shared/
│   ├── perplexityService.ts    # Core AI integration logic
│   └── types.ts                # Shared type definitions
└── call-perplexity/
    └── index.ts                # Main AI endpoint
```

### AI Integration Endpoint
```typescript
// Main edge function for AI processing
serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("OK", { status: 200, headers: corsHeaders });
  }

  try {
    const payload = await req.json();
    const result = await handleDashboardRequest(payload);
    
    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });
  }
});
```

## Authentication & Session Management

### JWT Token System
- **Token Expiration**: 3600 seconds (1 hour) default
- **Refresh Token Rotation**: Enabled for security
- **Session Persistence**: Automatic token refresh
- **Multi-device Support**: Concurrent sessions allowed

### Authentication Flow
```typescript
// Client-side session management
useEffect(() => {
  const initAuth = async () => {
    const { data } = await supabase.auth.getSession();
    setSession(data.session);
  };

  const { data: listener } = supabase.auth.onAuthStateChange(
    (_event, session) => setSession(session)
  );

  return () => listener?.subscription.unsubscribe();
}, []);
```

## Real-time Subscriptions

### WebSocket Architecture
```typescript
// Project-scoped real-time updates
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
        (payload) => updateWidgetState(payload.new)
    )
    .subscribe();
};
```

### Real-time Features
- **Widget Updates**: Live synchronization across users
- **Chat Messages**: Real-time conversation updates
- **Project Sharing**: Instant sharing notifications
- **Data Source Changes**: Live data source modifications

## API Layer Architecture

### Client-Side API Structure
```typescript
// Modular API organization
export const API = {
  projects: ProjectsAPI,      // Project CRUD operations
  dataSources: DataSourcesAPI, // Data source management
  widgets: WidgetsAPI,        // Widget lifecycle management
  projectShares: ProjectSharesAPI // Sharing and collaboration
};
```

### Error Handling Patterns
```typescript
// Consistent error handling across API calls
async create(widget: Omit<Widget, "id" | "created_at">): Promise<Widget> {
  const { data, error } = await supabase
    .from("widgets")
    .insert([widget])
    .select()
    .single();

  if (error) throw error;

  // Update project metadata with error handling
  try {
    await API.projects.incrementWidgetsCount(widget.project_id);
  } catch (countError) {
    console.error("Failed to update project widgets count:", countError);
    // Continue execution even if count update fails
  }

  return data as Widget;
}
```

## Performance Optimization

### Database Optimization
```sql
-- Optimized indexes for common queries
CREATE INDEX idx_widgets_project_position ON widgets(project_id, position);
CREATE INDEX idx_messages_project_created ON messages(project_id, created_at);
CREATE INDEX idx_datasources_project ON datasources(project_id);
```

### Edge Function Performance
```typescript
// Context optimization for large payloads
const optimizeContext = (context: any, maxSize: number) => {
  if (JSON.stringify(context).length > maxSize) {
    return truncatePreservingStructure(context, maxSize);
  }
  return context;
};

// Response caching
const cacheKey = `${mode}-${hashQuery(query)}`;
const cachedResponse = await cache.get(cacheKey);
if (cachedResponse) return cachedResponse;
```

## Security Architecture

### Environment Security
```toml
# Secure configuration management
[auth]
jwt_expiry = 3600
enable_signup = true
minimum_password_length = 6

[edge_runtime]
enabled = true
policy = "oneshot"
deno_version = 1
```

### API Security Measures
- **JWT Token Validation**: All requests validated against Supabase Auth
- **CORS Configuration**: Restricted cross-origin access
- **Rate Limiting**: API abuse prevention
- **Input Sanitization**: SQL injection and XSS prevention

## Monitoring & Observability

### Performance Tracking
```typescript
// Database monitoring
const trackQuery = (query: string, duration: number) => {
  if (duration > 1000) {
    console.warn(`Slow query detected: ${query} (${duration}ms)`);
  }
};

// Function monitoring
const trackFunctionCall = (functionName: string, duration: number) => {
  analytics.track('edge_function_call', {
    function: functionName,
    duration,
    timestamp: Date.now()
  });
};
```

## Reference Files
- Database Configuration: #[[file:server/supabase/config.toml]]
- AI Service: #[[file:server/supabase/functions/_shared/perplexityService.ts]]
- Type Definitions: #[[file:server/supabase/functions/_shared/types.ts]]
- API Client: #[[file:client/src/app/api/api.ts]]
- Projects API: #[[file:client/src/app/api/projects.ts]]
- Widgets API: #[[file:client/src/app/api/widgets.ts]]