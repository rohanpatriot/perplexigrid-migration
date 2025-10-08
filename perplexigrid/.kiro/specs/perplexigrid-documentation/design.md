# PerplexiGrid System Design Document

## Overview

PerplexiGrid is a sophisticated AI-powered analytics dashboard platform that transforms natural language queries into interactive data visualizations. The system leverages the Perplexity Sonar API to combine user-uploaded data with live web data, creating dynamic dashboards through conversational AI interactions.

### Core Value Proposition
- **Natural Language Interface**: Users create dashboards by describing what they want in plain English
- **AI-Powered Data Integration**: Combines user data with live web sources automatically
- **Interactive Visualizations**: 25+ widget types with drag-and-drop customization
- **Real-time Collaboration**: Multi-user project sharing and editing capabilities

## Architecture

### High-Level System Architecture

```mermaid
graph TB
    subgraph "Frontend Layer"
        A[React App] --> B[Material-UI Components]
        A --> C[ECharts Visualizations]
        A --> D[React Grid Layout]
    end
    
    subgraph "Authentication & State"
        E[Supabase Auth] --> F[Session Management]
        G[React Context] --> H[Theme Management]
        G --> I[Widget State]
    end
    
    subgraph "Backend Services"
        J[Supabase Database] --> K[Projects Table]
        J --> L[Widgets Table]
        J --> M[DataSources Table]
        J --> N[Messages Table]
        O[Supabase Edge Functions] --> P[Perplexity API Integration]
    end
    
    subgraph "External Services"
        Q[Perplexity Sonar API] --> R[Natural Language Processing]
        Q --> S[Web Data Retrieval]
        Q --> T[Structured Data Generation]
    end
    
    A --> E
    A --> J
    O --> Q
    
    style A fill:#e1f5fe
    style J fill:#f3e5f5
    style Q fill:#fff3e0
```

### Data Flow Architecture

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant S as Supabase
    participant E as Edge Function
    participant P as Perplexity API
    
    U->>F: Enter natural language query
    F->>S: Store message in database
    F->>E: Send query + context to edge function
    E->>P: Process with Sonar API (f1/l1/r1/r2 mode)
    P->>E: Return structured widget data
    E->>F: Return processed dashboard data
    F->>S: Store generated widgets
    F->>F: Render widgets with ECharts
    F->>U: Display interactive dashboard
```

## Components and Interfaces

### Frontend Component Hierarchy

```
App
├── ThemeProviderContext
├── BrowserRouter
└── Routes
    ├── AuthPages (Login, Signup, ForgotPassword)
    ├── ProjectsPage
    │   ├── ProjectsList
    │   ├── ProjectCard
    │   └── ProjectModals (Add, Edit, Delete)
    └── DashboardPage
        ├── DashboardHeader
        ├── ChatSidePanel
        ├── DataSourcesSidePanel
        ├── DashboardGrid
        │   └── WidgetFactory
        │       ├── ChartWidgets (Line, Bar, Pie, Area, etc.)
        │       ├── MetricWidgets (KPI, Stats, Progress, Gauge)
        │       ├── DataWidgets (Table, Text, Image)
        │       └── AdvancedWidgets (Heatmap, WordCloud, Treemap)
        └── ShareModal
```

### Core Interfaces

#### Widget System Interface
```typescript
interface WidgetTypeMap {
  LineChart: { xAxis: string[]; series: { name: string; data: number[] }[] };
  PieChart: { title: string; labels: string[]; values: number[] };
  BarChart: { title: string; categories: string[]; series: { name: string; data: number[] }[] };
  Table: { title: string; columns: string[]; rows: Record<string, any>[] };
  KPI: { title: string; value: number; trend?: number };
  // ... 20+ more widget types
}

interface WidgetConfig<K extends keyof WidgetTypeMap = keyof WidgetTypeMap> {
  id: string;
  name: string;
  type: K;
  data: WidgetTypeMap[K];
  x?: number; y?: number; w?: number; h?: number;
}
```

#### API Communication Interface
```typescript
interface DashboardRequestPayload {
  mode: 'f1' | 'l1' | 'r1' | 'r2';
  query: string;
  chatHistory?: Message[];
  structuredDataSource?: any;
  previousWidgetsJSON?: any;
  focusedWidgetsData?: any;
}

interface PerplexityResponse {
  widgets: WidgetConfig[];
  message: string;
  sources: string[];
}
```

### AI Integration Modes

#### Mode f1: Full-Featured Dashboard Generation
- **Purpose**: Create comprehensive dashboards with web data integration
- **Features**: 25+ widget types, live data fetching, complex visualizations
- **Use Case**: Initial dashboard creation from natural language prompts

#### Mode l1: Lightweight Embedded Mode
- **Purpose**: Fast rendering for embedded systems
- **Features**: Essential widgets only, no external data fetching
- **Use Case**: Real-time applications with performance constraints

#### Mode r1: Interactive Dashboard Updates
- **Purpose**: Modify existing dashboards based on follow-up queries
- **Features**: Context-aware updates, widget preservation/modification
- **Use Case**: Iterative dashboard refinement

#### Mode r2: Focused Widget Refinement
- **Purpose**: Precise control over individual widgets
- **Features**: Targeted widget updates, structure preservation
- **Use Case**: Fine-tuning specific visualizations

## Data Models

### Database Schema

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
        string token
        timestamp expires_at
        timestamp created_at
    }
```

### Widget Data Validation Schema

Each widget type has strict validation rules to ensure ECharts compatibility:

```typescript
// Example validation schemas
const LineChartSchema = {
  xAxis: { type: 'array', items: { type: 'string' }, required: true },
  series: {
    type: 'array',
    items: {
      type: 'object',
      properties: {
        name: { type: 'string', required: true },
        data: { type: 'array', items: { type: 'number' }, required: true }
      }
    },
    required: true
  }
};

const TableSchema = {
  title: { type: 'string', required: true },
  columns: { type: 'array', items: { type: 'string' }, required: true },
  rows: {
    type: 'array',
    items: { type: 'object' },
    required: true
  }
};
```

## Error Handling

### Frontend Error Handling Strategy

```typescript
// API Error Handling
class APIError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'APIError';
  }
}

// Widget Validation Error Handling
class WidgetValidationError extends Error {
  constructor(public widgetType: string, public validationErrors: string[]) {
    super(`Widget validation failed for ${widgetType}`);
    this.name = 'WidgetValidationError';
  }
}

// Global Error Boundary
const ErrorBoundary: React.FC = ({ children }) => {
  // Catches React component errors and displays fallback UI
};
```

### Backend Error Handling

```typescript
// Supabase Edge Function Error Handling
export async function handleDashboardRequest(payload: DashboardRequestPayload) {
  try {
    const response = await callPerplexityAPI(systemPrompt, messages);
    return response;
  } catch (error) {
    if (error.status === 429) {
      throw new Error('Rate limit exceeded. Please try again later.');
    }
    if (error.status === 401) {
      throw new Error('Invalid API key configuration.');
    }
    throw new Error(`API request failed: ${error.message}`);
  }
}
```

### Error Recovery Mechanisms

1. **Automatic Retry Logic**: Failed API calls retry with exponential backoff
2. **Graceful Degradation**: Fallback to cached data when live data unavailable
3. **User Feedback**: Clear error messages with actionable suggestions
4. **State Recovery**: Preserve user work during error scenarios

## Testing Strategy

### Frontend Testing Approach

```typescript
// Component Testing with React Testing Library
describe('WidgetFactory', () => {
  test('renders LineChart widget correctly', () => {
    const mockData = { xAxis: ['Jan', 'Feb'], series: [{ name: 'Sales', data: [100, 200] }] };
    render(<WidgetFactory type="LineChart" data={mockData} id="test-widget" />);
    expect(screen.getByRole('img')).toBeInTheDocument(); // ECharts canvas
  });
});

// API Integration Testing
describe('ProjectsAPI', () => {
  test('creates project successfully', async () => {
    const project = await ProjectsAPI.create('Test Project', 'Description');
    expect(project.name).toBe('Test Project');
    expect(project.id).toBeDefined();
  });
});
```

### AI Integration Testing

```typescript
// Mock Perplexity API responses for testing
const mockPerplexityResponse = {
  widgets: [
    {
      type: 'LineChart',
      data: { xAxis: ['Q1', 'Q2'], series: [{ name: 'Revenue', data: [1000, 1500] }] }
    }
  ],
  message: 'Dashboard created successfully',
  sources: ['https://example.com/data']
};

// Test different AI modes
describe('Perplexity Integration', () => {
  test('f1 mode generates full dashboard', async () => {
    const response = await handleDashboardRequest({
      mode: 'f1',
      query: 'Create a sales dashboard',
      structuredDataSource: mockData
    });
    expect(response.widgets).toHaveLength(3);
    expect(response.sources).toContain('https://');
  });
});
```

### End-to-End Testing Strategy

1. **User Journey Tests**: Complete flows from login to dashboard creation
2. **Cross-Browser Testing**: Ensure compatibility across modern browsers
3. **Performance Testing**: Validate dashboard rendering with large datasets
4. **Accessibility Testing**: Ensure WCAG compliance for all components

## Performance Considerations

### Frontend Optimization

1. **Code Splitting**: Lazy load widget components and routes
2. **Memoization**: React.memo for expensive widget renders
3. **Virtual Scrolling**: Handle large datasets in tables
4. **Bundle Optimization**: Tree shaking and dynamic imports

### Backend Optimization

1. **Database Indexing**: Optimize queries with proper indexes
2. **Connection Pooling**: Efficient database connection management
3. **Caching Strategy**: Cache frequently accessed project data
4. **API Rate Limiting**: Prevent abuse of Perplexity API

### Real-time Features

```typescript
// Supabase Real-time Subscriptions
const subscribeToProjectChanges = (projectId: string) => {
  return supabase
    .channel(`project-${projectId}`)
    .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'widgets', filter: `project_id=eq.${projectId}` },
        (payload) => {
          // Handle real-time widget updates
          updateWidgetState(payload.new);
        }
    )
    .subscribe();
};
```

## Security Considerations

### Authentication & Authorization

1. **Supabase Auth**: Secure user authentication with JWT tokens
2. **Row Level Security**: Database-level access control
3. **API Key Management**: Secure storage of Perplexity API keys
4. **Session Management**: Automatic token refresh and logout

### Data Protection

1. **Input Sanitization**: Validate all user inputs before processing
2. **SQL Injection Prevention**: Parameterized queries through Supabase
3. **XSS Protection**: Content Security Policy and input escaping
4. **CORS Configuration**: Restrict cross-origin requests

### Privacy Considerations

1. **Data Minimization**: Only collect necessary user data
2. **Encryption**: All data encrypted in transit and at rest
3. **User Consent**: Clear privacy policy and data usage terms
4. **Data Retention**: Automatic cleanup of old messages and temporary data

## Deployment Architecture

### Development Environment
```yaml
# docker-compose.yml for local development
version: '3.8'
services:
  frontend:
    build: ./client
    ports: ["5173:5173"]
    environment:
      - VITE_SUPABASE_URL=${SUPABASE_URL}
      - VITE_SUPABASE_KEY=${SUPABASE_ANON_KEY}
  
  supabase:
    image: supabase/supabase:latest
    ports: ["54321:54321"]
    environment:
      - POSTGRES_PASSWORD=${POSTGRES_PASSWORD}
```

### Production Deployment

1. **Frontend**: Deployed on Vercel with automatic deployments from Git
2. **Backend**: Supabase managed infrastructure with global CDN
3. **Edge Functions**: Deployed to Supabase Edge Runtime (Deno)
4. **Database**: PostgreSQL with automatic backups and scaling

### Monitoring & Observability

1. **Application Monitoring**: Error tracking with Sentry
2. **Performance Monitoring**: Core Web Vitals tracking
3. **API Monitoring**: Perplexity API usage and rate limiting
4. **Database Monitoring**: Query performance and connection health

## Scalability Considerations

### Horizontal Scaling

1. **Stateless Architecture**: All state managed in database or client
2. **CDN Distribution**: Static assets served from global CDN
3. **Database Scaling**: Supabase automatic scaling and read replicas
4. **Edge Function Scaling**: Automatic scaling based on demand

### Performance Optimization

1. **Lazy Loading**: Components and routes loaded on demand
2. **Image Optimization**: Automatic image compression and WebP conversion
3. **Bundle Splitting**: Separate bundles for different widget types
4. **Database Optimization**: Efficient queries and proper indexing

This design document provides a comprehensive technical foundation for understanding and extending the PerplexiGrid platform. The modular architecture supports both current functionality and future enhancements while maintaining performance and security standards.