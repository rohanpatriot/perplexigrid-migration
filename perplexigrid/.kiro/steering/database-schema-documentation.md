---
inclusion: always
---

# Database Schema Documentation

## Overview

PerplexiGrid uses PostgreSQL 17 as its primary database, managed through Supabase. The database schema is designed with Row Level Security (RLS) policies to ensure data isolation between users while supporting collaboration features.

## Database Architecture

### Core Entity Relationships

```mermaid
erDiagram
    USERS ||--o{ PROJECTS : owns
    PROJECTS ||--o{ WIDGETS : contains
    PROJECTS ||--o{ DATASOURCES : has
    PROJECTS ||--o{ MESSAGES : stores
    PROJECTS ||--o{ PROJECT_SHARES : shared_via
    
    USERS {
        uuid id PK
        string email
        string avatar_url
        timestamp created_at
        timestamp updated_at
    }
    
    PROJECTS {
        uuid id PK
        uuid user_id FK
        string name
        string description
        int sources_number
        int widgets_number
        string theme
        string[] shared_with
        timestamp created_at
        timestamp updated_at
    }
    
    WIDGETS {
        uuid id PK
        uuid project_id FK
        string name
        json data
        string widget_type
        int customization_type
        int position
        timestamp created_at
        timestamp updated_at
    }
    
    DATASOURCES {
        uuid id PK
        uuid project_id FK
        string name
        string path
        boolean is_link
        boolean added_by_ai
        timestamp created_at
        timestamp updated_at
    }
    
    MESSAGES {
        uuid id PK
        uuid project_id FK
        string message
        boolean from_user
        timestamp created_at
    }
    
    PROJECT_SHARES {
        uuid id PK
        uuid project_id FK
        string share_token
        string permission
        timestamp expires_at
        timestamp created_at
    }
```

## Table Definitions

### Users Table (Managed by Supabase Auth)

```sql
-- Supabase Auth automatically manages the users table
-- Located in auth.users schema
CREATE TABLE auth.users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    encrypted_password VARCHAR(255),
    email_confirmed_at TIMESTAMPTZ,
    invited_at TIMESTAMPTZ,
    confirmation_token VARCHAR(255),
    confirmation_sent_at TIMESTAMPTZ,
    recovery_token VARCHAR(255),
    recovery_sent_at TIMESTAMPTZ,
    email_change_token_new VARCHAR(255),
    email_change VARCHAR(255),
    email_change_sent_at TIMESTAMPTZ,
    last_sign_in_at TIMESTAMPTZ,
    raw_app_meta_data JSONB,
    raw_user_meta_data JSONB,
    is_super_admin BOOLEAN,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    phone VARCHAR(15),
    phone_confirmed_at TIMESTAMPTZ,
    phone_change VARCHAR(15),
    phone_change_token VARCHAR(255),
    phone_change_sent_at TIMESTAMPTZ,
    confirmed_at TIMESTAMPTZ GENERATED ALWAYS AS (LEAST(email_confirmed_at, phone_confirmed_at)) STORED,
    email_change_token_current VARCHAR(255) DEFAULT '',
    email_change_confirm_status SMALLINT DEFAULT 0,
    banned_until TIMESTAMPTZ,
    reauthentication_token VARCHAR(255),
    reauthentication_sent_at TIMESTAMPTZ,
    is_sso_user BOOLEAN DEFAULT FALSE,
    deleted_at TIMESTAMPTZ
);
```

### Projects Table

```sql
CREATE TABLE public.projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT DEFAULT '',
    sources_number INTEGER DEFAULT 0 CHECK (sources_number >= 0),
    widgets_number INTEGER DEFAULT 0 CHECK (widgets_number >= 0),
    theme VARCHAR(50) DEFAULT 'default',
    shared_with TEXT[] DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT projects_name_not_empty CHECK (LENGTH(TRIM(name)) > 0),
    CONSTRAINT projects_theme_valid CHECK (theme IN ('default', 'dark', 'light', 'blue', 'green', 'purple'))
);

-- Indexes for performance
CREATE INDEX idx_projects_user_id ON public.projects(user_id);
CREATE INDEX idx_projects_created_at ON public.projects(created_at DESC);
CREATE INDEX idx_projects_shared_with ON public.projects USING GIN(shared_with);

-- Updated timestamp trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_projects_updated_at 
    BEFORE UPDATE ON public.projects 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

**Field Descriptions:**
- `id`: Primary key, auto-generated UUID
- `user_id`: Foreign key to auth.users, owner of the project
- `name`: Project display name (required, non-empty)
- `description`: Optional project description
- `sources_number`: Cached count of data sources (maintained by triggers)
- `widgets_number`: Cached count of widgets (maintained by triggers)
- `theme`: Visual theme identifier for the project
- `shared_with`: Array of email addresses for collaboration
- `created_at`: Project creation timestamp
- `updated_at`: Last modification timestamp (auto-updated)

### Widgets Table

```sql
CREATE TABLE public.widgets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    data JSONB NOT NULL,
    widget_type VARCHAR(50) NOT NULL,
    customization_type INTEGER DEFAULT 0,
    position INTEGER DEFAULT 0 CHECK (position >= 0),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT widgets_name_not_empty CHECK (LENGTH(TRIM(name)) > 0),
    CONSTRAINT widgets_type_valid CHECK (widget_type IN (
        'LineChart', 'BarChart', 'PieChart', 'AreaChart', 'PlotChart',
        'Histogram', 'ScatterPlot', 'BoxPlot', 'HeatMap', 'WordCloud',
        'BubbleChart', 'TreeMap', 'KPI', 'StatsCard', 'Progress', 'Gauge',
        'Table', 'Text', 'SmallText', 'Image', 'Timeline', 'Map'
    )),
    CONSTRAINT widgets_data_not_empty CHECK (jsonb_typeof(data) = 'object')
);

-- Indexes for performance
CREATE INDEX idx_widgets_project_id ON public.widgets(project_id);
CREATE INDEX idx_widgets_project_position ON public.widgets(project_id, position);
CREATE INDEX idx_widgets_type ON public.widgets(widget_type);
CREATE INDEX idx_widgets_created_at ON public.widgets(created_at DESC);

-- GIN index for JSONB data queries
CREATE INDEX idx_widgets_data ON public.widgets USING GIN(data);

-- Updated timestamp trigger
CREATE TRIGGER update_widgets_updated_at 
    BEFORE UPDATE ON public.widgets 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Unique position per project constraint
CREATE UNIQUE INDEX idx_widgets_project_position_unique 
    ON public.widgets(project_id, position);
```

**Field Descriptions:**
- `id`: Primary key, auto-generated UUID
- `project_id`: Foreign key to projects table
- `name`: Widget display name (required, non-empty)
- `data`: JSONB containing widget-specific configuration (ECharts options, etc.)
- `widget_type`: Widget type identifier (validated against allowed types)
- `customization_type`: Level of customization applied (0 = default)
- `position`: Display order within the project (unique per project)
- `created_at`: Widget creation timestamp
- `updated_at`: Last modification timestamp (auto-updated)

### Data Sources Table

```sql
CREATE TABLE public.datasources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    path TEXT NOT NULL,
    is_link BOOLEAN DEFAULT FALSE,
    added_by_ai BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT datasources_name_not_empty CHECK (LENGTH(TRIM(name)) > 0),
    CONSTRAINT datasources_path_not_empty CHECK (LENGTH(TRIM(path)) > 0),
    CONSTRAINT datasources_path_format CHECK (
        (is_link = TRUE AND path ~ '^https?://') OR 
        (is_link = FALSE AND path ~ '^[a-zA-Z0-9_/-]+$')
    )
);

-- Indexes for performance
CREATE INDEX idx_datasources_project_id ON public.datasources(project_id);
CREATE INDEX idx_datasources_created_at ON public.datasources(created_at DESC);
CREATE INDEX idx_datasources_is_link ON public.datasources(is_link);
CREATE INDEX idx_datasources_added_by_ai ON public.datasources(added_by_ai);

-- Updated timestamp trigger
CREATE TRIGGER update_datasources_updated_at 
    BEFORE UPDATE ON public.datasources 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

**Field Descriptions:**
- `id`: Primary key, auto-generated UUID
- `project_id`: Foreign key to projects table
- `name`: Display name for the data source
- `path`: File path (Supabase Storage) or URL for external links
- `is_link`: TRUE for URLs, FALSE for uploaded files
- `added_by_ai`: TRUE if discovered by AI, FALSE if added by user
- `created_at`: Data source creation timestamp
- `updated_at`: Last modification timestamp (auto-updated)

### Messages Table

```sql
CREATE TABLE public.messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    from_user BOOLEAN NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT messages_content_not_empty CHECK (LENGTH(TRIM(message)) > 0),
    CONSTRAINT messages_content_length CHECK (LENGTH(message) <= 10000)
);

-- Indexes for performance
CREATE INDEX idx_messages_project_id ON public.messages(project_id);
CREATE INDEX idx_messages_project_created ON public.messages(project_id, created_at);
CREATE INDEX idx_messages_from_user ON public.messages(from_user);

-- Full-text search index for message content
CREATE INDEX idx_messages_content_search ON public.messages USING GIN(to_tsvector('english', message));
```

**Field Descriptions:**
- `id`: Primary key, auto-generated UUID
- `project_id`: Foreign key to projects table
- `message`: Message content (max 10,000 characters)
- `from_user`: TRUE for user messages, FALSE for AI responses
- `created_at`: Message timestamp (for conversation ordering)

### Project Shares Table

```sql
CREATE TABLE public.project_shares (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    share_token VARCHAR(12) NOT NULL UNIQUE,
    permission VARCHAR(20) DEFAULT 'view',
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT project_shares_token_format CHECK (LENGTH(share_token) = 12),
    CONSTRAINT project_shares_permission_valid CHECK (permission IN ('view', 'edit', 'admin')),
    CONSTRAINT project_shares_expires_future CHECK (expires_at IS NULL OR expires_at > created_at)
);

-- Indexes for performance
CREATE INDEX idx_project_shares_project_id ON public.project_shares(project_id);
CREATE INDEX idx_project_shares_token ON public.project_shares(share_token);
CREATE INDEX idx_project_shares_expires_at ON public.project_shares(expires_at);

-- Unique constraint: one share per project
CREATE UNIQUE INDEX idx_project_shares_project_unique ON public.project_shares(project_id);
```

**Field Descriptions:**
- `id`: Primary key, auto-generated UUID
- `project_id`: Foreign key to projects table
- `share_token`: Unique 12-character token for sharing (generated by nanoid)
- `permission`: Access level ('view', 'edit', 'admin')
- `expires_at`: Optional expiration timestamp
- `created_at`: Share creation timestamp

## Row Level Security (RLS) Policies

### Projects Table Policies

```sql
-- Enable RLS on projects table
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

-- Users can only access their own projects
CREATE POLICY "Users can access own projects" ON public.projects
    FOR ALL USING (auth.uid() = user_id);

-- Users can view projects shared with them
CREATE POLICY "Users can view shared projects" ON public.projects
    FOR SELECT USING (
        auth.uid() = user_id OR 
        auth.email() = ANY(shared_with)
    );

-- Only project owners can modify projects
CREATE POLICY "Only owners can modify projects" ON public.projects
    FOR UPDATE USING (auth.uid() = user_id);

-- Only project owners can delete projects
CREATE POLICY "Only owners can delete projects" ON public.projects
    FOR DELETE USING (auth.uid() = user_id);
```

### Widgets Table Policies

```sql
-- Enable RLS on widgets table
ALTER TABLE public.widgets ENABLE ROW LEVEL SECURITY;

-- Users can access widgets from their projects
CREATE POLICY "Users can access widgets from own projects" ON public.widgets
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.projects 
            WHERE projects.id = widgets.project_id 
            AND projects.user_id = auth.uid()
        )
    );

-- Users can view widgets from shared projects
CREATE POLICY "Users can view widgets from shared projects" ON public.widgets
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.projects 
            WHERE projects.id = widgets.project_id 
            AND (
                projects.user_id = auth.uid() OR 
                auth.email() = ANY(projects.shared_with)
            )
        )
    );
```

### Data Sources Table Policies

```sql
-- Enable RLS on datasources table
ALTER TABLE public.datasources ENABLE ROW LEVEL SECURITY;

-- Users can access data sources from their projects
CREATE POLICY "Users can access datasources from own projects" ON public.datasources
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.projects 
            WHERE projects.id = datasources.project_id 
            AND projects.user_id = auth.uid()
        )
    );

-- Users can view data sources from shared projects
CREATE POLICY "Users can view datasources from shared projects" ON public.datasources
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.projects 
            WHERE projects.id = datasources.project_id 
            AND (
                projects.user_id = auth.uid() OR 
                auth.email() = ANY(projects.shared_with)
            )
        )
    );
```

### Messages Table Policies

```sql
-- Enable RLS on messages table
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Users can access messages from their projects
CREATE POLICY "Users can access messages from own projects" ON public.messages
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.projects 
            WHERE projects.id = messages.project_id 
            AND projects.user_id = auth.uid()
        )
    );

-- Users can view messages from shared projects
CREATE POLICY "Users can view messages from shared projects" ON public.messages
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.projects 
            WHERE projects.id = messages.project_id 
            AND (
                projects.user_id = auth.uid() OR 
                auth.email() = ANY(projects.shared_with)
            )
        )
    );
```

### Project Shares Table Policies

```sql
-- Enable RLS on project_shares table
ALTER TABLE public.project_shares ENABLE ROW LEVEL SECURITY;

-- Only project owners can manage shares
CREATE POLICY "Only owners can manage project shares" ON public.project_shares
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.projects 
            WHERE projects.id = project_shares.project_id 
            AND projects.user_id = auth.uid()
        )
    );

-- Anyone can read shares by token (for public access)
CREATE POLICY "Public can read shares by token" ON public.project_shares
    FOR SELECT USING (TRUE);
```

## Database Functions and Triggers

### Widget Position Management

```sql
-- Function to update widget positions in bulk
CREATE OR REPLACE FUNCTION update_widget_positions(position_updates jsonb)
RETURNS void AS $$
DECLARE
    update_record jsonb;
BEGIN
    -- Loop through each position update
    FOR update_record IN SELECT * FROM jsonb_array_elements(position_updates)
    LOOP
        UPDATE public.widgets 
        SET position = (update_record->>'position')::integer,
            updated_at = NOW()
        WHERE id = (update_record->>'id')::uuid;
    END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION update_widget_positions(jsonb) TO authenticated;
```

### Project Counter Maintenance

```sql
-- Function to recalculate project counters
CREATE OR REPLACE FUNCTION recalculate_project_counters(project_uuid uuid)
RETURNS void AS $$
BEGIN
    UPDATE public.projects 
    SET 
        widgets_number = (
            SELECT COUNT(*) FROM public.widgets 
            WHERE project_id = project_uuid
        ),
        sources_number = (
            SELECT COUNT(*) FROM public.datasources 
            WHERE project_id = project_uuid
        ),
        updated_at = NOW()
    WHERE id = project_uuid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to maintain widget count
CREATE OR REPLACE FUNCTION maintain_widget_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE public.projects 
        SET widgets_number = widgets_number + 1,
            updated_at = NOW()
        WHERE id = NEW.project_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE public.projects 
        SET widgets_number = GREATEST(0, widgets_number - 1),
            updated_at = NOW()
        WHERE id = OLD.project_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create triggers
CREATE TRIGGER trigger_maintain_widget_count
    AFTER INSERT OR DELETE ON public.widgets
    FOR EACH ROW EXECUTE FUNCTION maintain_widget_count();

-- Similar trigger for data sources
CREATE OR REPLACE FUNCTION maintain_datasource_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE public.projects 
        SET sources_number = sources_number + 1,
            updated_at = NOW()
        WHERE id = NEW.project_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE public.projects 
        SET sources_number = GREATEST(0, sources_number - 1),
            updated_at = NOW()
        WHERE id = OLD.project_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trigger_maintain_datasource_count
    AFTER INSERT OR DELETE ON public.datasources
    FOR EACH ROW EXECUTE FUNCTION maintain_datasource_count();
```

## Database Migrations and Seeding

### Migration Strategy

PerplexiGrid uses Supabase's migration system for database schema management:

```bash
# Create a new migration
supabase migration new create_projects_table

# Apply migrations
supabase db push

# Reset database with migrations
supabase db reset
```

### Sample Migration File

```sql
-- migrations/20240101000000_initial_schema.sql

-- Create projects table
CREATE TABLE public.projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT DEFAULT '',
    sources_number INTEGER DEFAULT 0,
    widgets_number INTEGER DEFAULT 0,
    theme VARCHAR(50) DEFAULT 'default',
    shared_with TEXT[] DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can access own projects" ON public.projects
    FOR ALL USING (auth.uid() = user_id);

-- Create indexes
CREATE INDEX idx_projects_user_id ON public.projects(user_id);
CREATE INDEX idx_projects_created_at ON public.projects(created_at DESC);

-- Continue with other tables...
```

### Database Seeding

```sql
-- seed.sql - Development data for testing

-- Insert sample projects (only in development)
INSERT INTO public.projects (id, user_id, name, description, theme) VALUES
    ('550e8400-e29b-41d4-a716-446655440001', auth.uid(), 'Sample Sales Dashboard', 'Q4 2024 sales analysis', 'default'),
    ('550e8400-e29b-41d4-a716-446655440002', auth.uid(), 'Marketing Analytics', 'Campaign performance tracking', 'blue');

-- Insert sample widgets
INSERT INTO public.widgets (project_id, name, data, widget_type, position) VALUES
    ('550e8400-e29b-41d4-a716-446655440001', 'Revenue Chart', 
     '{"type": "LineChart", "xAxis": ["Jan", "Feb", "Mar"], "series": [{"name": "Revenue", "data": [1000, 1200, 1100]}]}',
     'LineChart', 0),
    ('550e8400-e29b-41d4-a716-446655440001', 'Total Sales KPI',
     '{"type": "KPI", "title": "Total Sales", "value": 3300, "trend": 15}',
     'KPI', 1);
```

## Performance Optimization

### Database Indexing Strategy

```sql
-- Primary indexes for foreign key relationships
CREATE INDEX idx_widgets_project_id ON public.widgets(project_id);
CREATE INDEX idx_datasources_project_id ON public.datasources(project_id);
CREATE INDEX idx_messages_project_id ON public.messages(project_id);

-- Composite indexes for common query patterns
CREATE INDEX idx_widgets_project_position ON public.widgets(project_id, position);
CREATE INDEX idx_messages_project_created ON public.messages(project_id, created_at);

-- Specialized indexes
CREATE INDEX idx_widgets_data ON public.widgets USING GIN(data);  -- JSONB queries
CREATE INDEX idx_projects_shared_with ON public.projects USING GIN(shared_with);  -- Array queries
CREATE INDEX idx_messages_content_search ON public.messages USING GIN(to_tsvector('english', message));  -- Full-text search
```

### Query Optimization Examples

```sql
-- Optimized query for dashboard loading
EXPLAIN ANALYZE
SELECT 
    p.id, p.name, p.theme,
    w.id as widget_id, w.name as widget_name, w.data, w.widget_type, w.position
FROM public.projects p
LEFT JOIN public.widgets w ON p.id = w.project_id
WHERE p.user_id = auth.uid()
    AND p.id = $1
ORDER BY w.position ASC;

-- Optimized query for project list with counts
EXPLAIN ANALYZE
SELECT 
    id, name, description, 
    sources_number, widgets_number,
    created_at
FROM public.projects 
WHERE user_id = auth.uid()
ORDER BY created_at DESC
LIMIT 20;
```

### Connection Pooling Configuration

```toml
# supabase/config.toml
[db.pooler]
enabled = true
port = 54329
pool_mode = "transaction"
default_pool_size = 20
max_client_conn = 100
```

## Backup and Recovery

### Automated Backups

Supabase provides automated daily backups for production databases:

```sql
-- Manual backup creation
SELECT pg_dump('postgresql://user:pass@host:port/dbname') AS backup_data;

-- Point-in-time recovery (Supabase Pro feature)
-- Available through Supabase dashboard
```

### Data Export Procedures

```sql
-- Export project data for user
CREATE OR REPLACE FUNCTION export_user_data(user_uuid uuid)
RETURNS jsonb AS $$
DECLARE
    result jsonb;
BEGIN
    SELECT jsonb_build_object(
        'projects', (
            SELECT jsonb_agg(
                jsonb_build_object(
                    'id', p.id,
                    'name', p.name,
                    'description', p.description,
                    'widgets', (
                        SELECT jsonb_agg(w.*) FROM public.widgets w 
                        WHERE w.project_id = p.id
                    ),
                    'datasources', (
                        SELECT jsonb_agg(d.*) FROM public.datasources d 
                        WHERE d.project_id = p.id
                    ),
                    'messages', (
                        SELECT jsonb_agg(m.*) FROM public.messages m 
                        WHERE m.project_id = p.id
                    )
                )
            ) FROM public.projects p WHERE p.user_id = user_uuid
        )
    ) INTO result;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

## Monitoring and Maintenance

### Database Health Monitoring

```sql
-- Monitor table sizes
SELECT 
    schemaname,
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size
FROM pg_tables 
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;

-- Monitor index usage
SELECT 
    schemaname,
    tablename,
    indexname,
    idx_scan,
    idx_tup_read,
    idx_tup_fetch
FROM pg_stat_user_indexes
ORDER BY idx_scan DESC;

-- Monitor slow queries
SELECT 
    query,
    calls,
    total_time,
    mean_time,
    rows
FROM pg_stat_statements
ORDER BY mean_time DESC
LIMIT 10;
```

### Maintenance Tasks

```sql
-- Vacuum and analyze tables
VACUUM ANALYZE public.projects;
VACUUM ANALYZE public.widgets;
VACUUM ANALYZE public.datasources;
VACUUM ANALYZE public.messages;

-- Reindex tables periodically
REINDEX TABLE public.widgets;
REINDEX INDEX idx_widgets_data;

-- Update table statistics
ANALYZE public.projects;
```

## Development and Testing

### Local Development Setup

```bash
# Start local Supabase
supabase start

# Apply migrations
supabase db push

# Seed development data
supabase db seed
```

### Database Testing

```sql
-- Test data integrity
SELECT 
    p.id,
    p.widgets_number,
    COUNT(w.id) as actual_widgets
FROM public.projects p
LEFT JOIN public.widgets w ON p.id = w.project_id
GROUP BY p.id, p.widgets_number
HAVING p.widgets_number != COUNT(w.id);

-- Test RLS policies
SET ROLE authenticated;
SET request.jwt.claims TO '{"sub": "test-user-id", "email": "test@example.com"}';

SELECT * FROM public.projects;  -- Should only return user's projects
```

## Reference Files

- **Supabase Configuration**: #[[file:server/supabase/config.toml]]
- **Type Definitions**: #[[file:client/src/types/project.ts]], #[[file:client/src/types/widget.ts]], #[[file:client/src/types/dataSource.ts]], #[[file:client/src/types/message.ts]]
- **API Documentation**: #[[file:.kiro/steering/internal-api-documentation.md]]
- **Backend Architecture**: #[[file:.kiro/steering/backend-architecture.md]]
- **Projects API**: #[[file:client/src/app/api/projects.ts]]
- **Widgets API**: #[[file:client/src/app/api/widgets.ts]]
- **Data Sources API**: #[[file:client/src/app/api/dataSources.ts]]
- **Messages API**: #[[file:client/src/app/api/messages.ts]]