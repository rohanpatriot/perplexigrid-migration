---
inclusion: always
---

# AI-Powered Dashboard Creation Workflow

## Overview

PerplexiGrid's AI-powered dashboard creation system transforms natural language queries into interactive data visualizations using the Perplexity Sonar API. The system supports conversational interactions, data source integration, and iterative dashboard refinement through four distinct AI operational modes.

## Natural Language Query Processing

### Query Types and Examples

#### Initial Dashboard Creation Queries
```typescript
// Business Intelligence Queries
"Create a sales dashboard for Q4 2024"
"Build a financial analysis with revenue trends"
"Generate a marketing performance overview"
"Show me customer acquisition metrics"

// Data Analysis Queries
"Analyze website traffic patterns"
"Compare product performance across regions"
"Create a social media engagement dashboard"
"Show inventory levels and trends"

// Industry-Specific Queries
"Build a healthcare patient flow dashboard"
"Create an e-commerce conversion funnel"
"Generate a supply chain visibility dashboard"
"Show real estate market trends"
```

#### Follow-up and Refinement Queries
```typescript
// Adding Visualizations
"Add a pie chart showing the breakdown"
"Include a trend analysis for the last 6 months"
"Show the data in a different format"
"Add a table with detailed numbers"

// Modifying Existing Widgets
"Change the chart type to bar chart"
"Update the color scheme to blue"
"Modify the data range to last quarter"
"Make the KPI widget larger"

// Data Integration
"Include live stock prices"
"Add weather data for comparison"
"Fetch the latest social media metrics"
"Compare with industry benchmarks"
```

#### Invalid or Vague Queries
```typescript
// System handles these gracefully
"ok", "yes", "continue", "go on"
// Response: "Could you please specify what kind of visualization or analysis you'd like to see?"

"make it better"
// Response: "I'd be happy to improve your dashboard! Could you tell me what specific changes you'd like?"
```

## AI Operational Modes

### Mode f1: Full-Featured Dashboard Generation

**Purpose**: Complete dashboard creation from natural language prompts with web data integration

**Workflow**:
```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant E as Edge Function
    participant P as Perplexity API
    participant W as Web Sources
    participant D as Database
    
    U->>F: "Create a sales dashboard"
    F->>E: Send f1 mode request
    E->>P: Process with full system prompt
    P->>W: Fetch live web data
    W->>P: Return structured data
    P->>E: Generate widget JSON + sources
    E->>F: Return dashboard configuration
    F->>D: Save widgets and data sources
    F->>U: Render interactive dashboard
```

**Features**:
- 21+ widget types support
- Live web data integration
- Multi-source data analysis
- Comprehensive visualizations
- External data source discovery

**System Prompt Structure**:
```typescript
const f1SystemPrompt = `
Context: You are an AI assistant helping to generate dynamic, interactive analytics dashboards...

User message: {{userMessage}}
Available user data sources: {{structuredDataSource}}

Instructions:
- Interpret the user message as a data analysis request
- If data is missing, fetch live data from the web
- Merge user-uploaded data with live data when relevant
- Generate JSON with widgets, message, and sources

Widget Types: [21+ widget schemas]
Validation Rules: [Strict data validation]
Output format: { "widgets": [...], "message": "...", "sources": [...] }
`;
```

### Mode l1: Lightweight Embedded Mode

**Purpose**: Fast, minimal dashboard generation for performance-critical applications

**Features**:
- Essential widgets only (LineChart, BarChart, PieChart, KPI, Table)
- No external data fetching
- ECharts optimized output
- Minimal resource usage
- Immediate rendering

**Use Cases**:
```typescript
// Quick data previews
"Show a simple chart of this data"
"Create a basic KPI widget"
"Generate a lightweight table view"
```

**System Prompt Optimization**:
```typescript
const l1SystemPrompt = `
Context: You are a real-time dashboard generator for a lightweight embedded system...

Instructions:
- Use only provided structured data
- Output only essential widgets
- No external data fetching
- ECharts compatibility required

Allowed widget types: LineChart, BarChart, PieChart, KPI, Table
Output: { "widgets": [...], "message": "...", "sources": [] }
`;
```

### Mode r1: Interactive Dashboard Updates

**Purpose**: Context-aware dashboard modifications based on conversation history

**Workflow**:
```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant E as Edge Function
    participant P as Perplexity API
    participant D as Database
    
    U->>F: "Add a pie chart breakdown"
    F->>E: Send r1 mode with chat history + current widgets
    E->>P: Process with context awareness
    P->>E: Generate updated dashboard JSON
    E->>F: Return modified widget configuration
    F->>D: Update widget database
    F->>U: Render updated dashboard
```

**Features**:
- Preserves existing widgets when appropriate
- Adds complementary visualizations
- Maintains conversation continuity
- Intelligent widget selection
- Context-aware modifications

**Context Management**:
```typescript
const buildR1Context = {
  chatHistory: previousMessages,
  previousWidgets: currentDashboardState,
  userDataSources: availableDataSources,
  userQuery: newRequest
};
```

### Mode r2: Focused Widget Refinement

**Purpose**: Precise modification of specific widgets with minimal dashboard disruption

**Features**:
- Surgical precision targeting
- Widget ID-based targeting
- Structure preservation
- Minimal side effects

**Use Cases**:
```typescript
// Specific widget modifications
"Change the line chart to a bar chart"
"Update the KPI value format"
"Modify the table columns"
```

## Chat Interface and Conversation Management

### Chat Component Architecture
```typescript
interface ChatBoxProps {
  value: string;                    // Current message input
  onChange: (message: string) => void;
  onSend: (message: string) => void;
  disabledSend: boolean;           // Loading state
  referencedWidget?: {             // Widget reference for context
    id: string;
  };
  getWidget?: (id: string) => void; // Widget lookup function
}

const ChatBox: React.FC<ChatBoxProps> = ({ value, onChange, onSend, disabledSend, referencedWidget }) => {
  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      onSend(value);
      onChange("");
    }
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
      {referencedWidget && (
        <Chip
          label={`Referenced: ${getWidget(referencedWidget.id)}`}
          size="small"
          color="primary"
          variant="outlined"
        />
      )}
      <TextField
        fullWidth
        placeholder="Type a message..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        multiline
        maxRows={10}
      />
    </Box>
  );
};
```

### Message Processing Pipeline
```typescript
const handleSendMessage = async (message: string) => {
  if (!projectId || !message.trim()) return;

  setLoading(true);
  setDashboardLoading(true);

  try {
    // 1. Save user message
    await saveUserMessage(message, projectId);

    // 2. Get structured data sources
    const structuredData = await getStructuredData(projectId);

    // 3. Determine AI mode
    const isFirstMessage = messages.length === 0;
    const mode = isFirstMessage ? "f1" : "r1";

    // 4. Call Edge Function
    const response = await callEdgeFunction(message, structuredData, isFirstMessage, projectId);

    // 5. Process AI response
    const responseData = response.data.choices[0].message.content;
    let parsedJSON;

    try {
      const cleanData = responseData.replace(/```json|```/g, "").trim();
      parsedJSON = JSON.parse(cleanData);
      setReturnOnlyMessage(!parsedJSON.widgets);
    } catch (parseError) {
      parsedJSON = { message: responseData };
      setReturnOnlyMessage(true);
    }

    // 6. Save widgets if generated
    if (!returnOnlyMessage && parsedJSON.widgets) {
      await saveWidgets(parsedJSON.widgets, projectId);
    }

    // 7. Save AI response
    await saveAIResponse(parsedJSON.message, projectId);

    // 8. Save data sources if discovered
    if (parsedJSON.sources) {
      await saveDataSources(parsedJSON.sources, projectId);
    }

    // 9. Refresh messages
    await fetchMessages();
  } catch (err) {
    setError(err instanceof Error ? err.message : "Error processing message");
  } finally {
    setLoading(false);
    setDashboardLoading(false);
    setReferencedWidget(null);
  }
};
```

### Conversation State Management
```typescript
interface ConversationState {
  messages: Message[];              // Chat history
  referencedWidget: {              // Currently referenced widget
    id: string;
  } | null;
  loading: boolean;                // Message processing state
  dashboardLoading: boolean;       // Widget generation state
  error: string | null;           // Error state
}

// Message cleaning for display
const cleanAIResponseForDisplay = (text: string): string => {
  let cleaned = text;
  
  // Remove JSON code blocks
  cleaned = cleaned.replace(/```json[\s\S]*?```/g, "");
  cleaned = cleaned.replace(/```json[\s\S]*$/g, "");
  
  // Remove JSON fragments
  cleaned = cleaned.replace(/^\s*\]\s*\}[\s\S]*$/g, "");
  cleaned = cleaned.replace(/\]\s*\}[\s\S]*$/g, "");
  
  // Clean up whitespace
  cleaned = cleaned.replace(/\s+/g, " ").trim();
  
  return cleaned;
};
```

## Data Source Integration

### Data Source Types
```typescript
interface DataSource {
  id: string;
  name: string;
  path: string;                    // File path or URL
  project_id: string;
  is_link: boolean;               // File upload vs URL
  added_by_ai: boolean;           // AI-discovered vs user-added
  created_at: string;
}
```

### User-Uploaded Data Sources
```typescript
// File upload workflow
const createFileDataSource = async ({ file, name, projectId }: {
  file: File;
  name?: string;
  projectId: string;
}) => {
  const user = await supabase.auth.getUser();
  const userId = user.data.user?.id;
  
  const fileName = `${Date.now()}_${file.name}`;
  const path = `${userId}/${fileName}`;

  // Upload to Supabase Storage
  const { error: uploadError } = await supabase.storage
    .from("files")
    .upload(path, file);

  if (uploadError) throw uploadError;

  // Create data source record
  await DataSourcesAPI.create({
    name: name || file.name,
    path,
    projectId,
    isLink: false,
  });
};

// URL data source workflow
const createLinkDataSource = async ({ url, name, projectId }: {
  url: string;
  name: string;
  projectId: string;
}) => {
  await DataSourcesAPI.create({
    name: name || "Untitled",
    path: url,
    projectId,
    isLink: true,
  });
};
```

### AI Data Source Discovery
```typescript
// AI automatically discovers and saves relevant data sources
const saveDataSources = async (sources: string[], projectId: string) => {
  for (const source of sources) {
    const url = source.trim();
    const name = url.replace(/^https?:\/\//, "").split("/")[0];
    
    await DataSourcesAPI.create({
      projectId,
      name,
      path: url,
      isLink: true,
      addedByAi: true,        // Mark as AI-discovered
    });
  }
};
```

### Data Source Integration in AI Queries
```typescript
const getStructuredData = async (projectId: string) => {
  const dataSources = await API.dataSources.getAll(projectId);
  
  // Convert to structured format for AI
  return dataSources.reduce((acc, source) => {
    (acc as Record<string, string>)[source.name] = source.path;
    return acc;
  }, {});
};

// Example structured data sent to AI
const structuredDataExample = {
  "sales_data.csv": "user_files/12345/sales_data.csv",
  "inventory.xlsx": "user_files/12345/inventory.xlsx",
  "google.com": "https://google.com",
  "yahoo_finance": "https://finance.yahoo.com"
};
```

## Dashboard Refinement and Iteration Process

### Iterative Refinement Workflow
```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant AI as AI System
    participant D as Dashboard
    
    U->>F: Initial query: "Create sales dashboard"
    F->>AI: Process with f1 mode
    AI->>D: Generate initial dashboard
    D->>U: Display dashboard v1
    
    U->>F: "Add pie chart breakdown"
    F->>AI: Process with r1 mode + context
    AI->>D: Update dashboard
    D->>U: Display dashboard v2
    
    U->>F: "Change colors to blue theme"
    F->>AI: Process with r2 mode + widget focus
    AI->>D: Modify specific widgets
    D->>U: Display dashboard v3
```

### Context Preservation
```typescript
// Context building for iterative refinement
const buildIterationContext = async (projectId: string) => {
  const [chatHistory, currentWidgets, dataSources] = await Promise.all([
    MessageAPI.getAll(projectId),
    WidgetsAPI.getAll(projectId),
    DataSourcesAPI.getAll(projectId)
  ]);

  return {
    chatHistory: optimizeChatHistory(chatHistory),
    previousWidgets: currentWidgets,
    structuredDataSources: formatDataSources(dataSources)
  };
};

// Chat history optimization for context
const optimizeChatHistory = (messages: Message[], maxTokens: number = 4000) => {
  // Keep recent messages and important context
  const recentMessages = messages.slice(-10);
  const importantMessages = messages.filter(msg => 
    msg.content.includes("dashboard") || 
    msg.content.includes("widget") ||
    msg.content.includes("chart")
  );
  
  return [...new Set([...importantMessages, ...recentMessages])];
};
```

### Widget Reference System
```typescript
// Widget referencing for focused editing
interface ReferencedWidget {
  id: string;
  name: string;
  type: string;
}

const handleWidgetReference = (widgetId: string) => {
  setReferencedWidget({ id: widgetId });
  // Next message will include this widget as context
};

// AI receives focused widget data for r2 mode
const focusedWidgetData = {
  id: "widget-123",
  type: "LineChart",
  data: { /* current widget data */ },
  name: "Sales Trend Chart"
};
```

## AI Response Processing and Validation

### Response Parsing Pipeline
```typescript
const processAPIResponse = async (response: any) => {
  if (!response.data?.choices) {
    throw new Error("Invalid response format from API");
  }

  const responseData = response.data.choices[0].message.content;
  
  try {
    // Clean and parse JSON response
    const cleanData = responseData.replace(/```json|```/g, "").trim();
    const parsedJSON = JSON.parse(cleanData);
    
    // Validate response structure
    validateResponseStructure(parsedJSON);
    
    return parsedJSON;
  } catch (parseError) {
    // Fallback for non-JSON responses
    return { 
      message: responseData, 
      widgets: [], 
      sources: [] 
    };
  }
};
```

### Widget Validation
```typescript
const validateWidgetSchema = (widget: any): boolean => {
  const requiredFields = ['type', 'title'];
  
  // Check required fields
  for (const field of requiredFields) {
    if (!widget[field]) return false;
  }
  
  // Validate widget-specific schema
  const validator = widgetValidators[widget.type];
  return validator ? validator(widget) : false;
};

// Type-specific validators
const widgetValidators = {
  LineChart: (data: any) => {
    return Array.isArray(data.xAxis) && 
           Array.isArray(data.series) &&
           data.series.every((s: any) => s.name && Array.isArray(s.data));
  },
  Table: (data: any) => {
    return Array.isArray(data.columns) && 
           Array.isArray(data.rows) &&
           data.rows.every((row: any) => typeof row === 'object');
  },
  KPI: (data: any) => {
    return typeof data.value === 'number' && typeof data.title === 'string';
  }
};
```

### Data Type Conversion
```typescript
const convertDataTypes = (widget: any) => {
  // Ensure numeric values are numbers, not strings
  if (widget.series) {
    widget.series.forEach((series: any) => {
      if (series.data) {
        series.data = series.data.map((value: any) => 
          typeof value === 'string' ? parseFloat(value) || 0 : value
        );
      }
    });
  }
  
  // Convert string numbers in other contexts
  if (widget.values && Array.isArray(widget.values)) {
    widget.values = widget.values.map((value: any) => 
      typeof value === 'string' ? parseFloat(value) || 0 : value
    );
  }
  
  return widget;
};
```

## Error Handling and Recovery

### AI Response Error Handling
```typescript
const handleAPIError = (error: any) => {
  if (error.status === 429) {
    return {
      message: "Rate limit exceeded. Please try again in a moment.",
      widgets: [],
      sources: [],
      retryAfter: 60
    };
  }
  
  if (error.status === 401) {
    return {
      message: "Authentication error. Please check API configuration.",
      widgets: [],
      sources: []
    };
  }
  
  return {
    message: "An error occurred while processing your request. Please try rephrasing your query.",
    widgets: [],
    sources: []
  };
};
```

### Fallback Strategies
```typescript
const handleResponseFailure = (originalQuery: string, context: ConversationContext) => {
  // Try simplified mode if complex mode fails
  if (context.mode === "f1") {
    return retryWithMode("l1", originalQuery, context);
  }
  
  // Provide helpful error message with suggestions
  return {
    message: `I couldn't process that request. Try being more specific about what kind of visualization you'd like to see. For example:
    - "Create a bar chart showing sales by month"
    - "Add a KPI widget for total revenue"
    - "Show a table with customer data"`,
    widgets: [],
    sources: []
  };
};
```

### User Experience During Errors
```typescript
// Loading states and error feedback
const ChatInterface = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  return (
    <Box>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
          <Button onClick={() => setError(null)}>Dismiss</Button>
        </Alert>
      )}
      
      <ChatBox
        disabledSend={loading}
        onSend={handleSendMessage}
        // ... other props
      />
      
      {loading && (
        <Box display="flex" alignItems="center" gap={1} mt={1}>
          <CircularProgress size={16} />
          <Typography variant="body2" color="text.secondary">
            Generating dashboard...
          </Typography>
        </Box>
      )}
    </Box>
  );
};
```

## Performance Optimization

### Request Optimization
```typescript
const optimizeRequest = (payload: DashboardRequestPayload) => {
  // Compress large context data
  if (payload.chatHistory && payload.chatHistory.length > 20) {
    payload.chatHistory = payload.chatHistory.slice(-10);
  }
  
  // Truncate large data sources
  if (payload.structuredDataSource) {
    payload.structuredDataSource = truncateDataSource(payload.structuredDataSource, 10000);
  }
  
  return payload;
};
```

### Response Caching
```typescript
const cacheResponse = (query: string, response: any, ttl: number = 300) => {
  const cacheKey = generateCacheKey(query);
  cache.set(cacheKey, response, ttl);
};

const getCachedResponse = (query: string) => {
  const cacheKey = generateCacheKey(query);
  return cache.get(cacheKey);
};
```

## Best Practices for Natural Language Queries

### Effective Query Patterns
```typescript
// Specific and actionable queries
"Create a line chart showing monthly revenue for 2024"
"Add a pie chart breaking down sales by product category"
"Show a KPI widget for customer acquisition cost"

// Context-rich queries
"Based on the uploaded sales data, create a dashboard showing trends and top performers"
"Using the inventory data, show stock levels and reorder alerts"

// Comparative queries
"Compare this quarter's performance to last quarter"
"Show year-over-year growth in a bar chart"
```

### Query Optimization Tips
```typescript
// Include specific details
"Show revenue trends" → "Show monthly revenue trends for the last 12 months"

// Specify visualization type
"Show the data" → "Create a bar chart showing the data by category"

// Provide context
"Make it better" → "Change the line chart to a bar chart and add trend indicators"
```

## Reference Files
- Chat Box: #[[file:client/src/app/dashboard/components/chat/ChatBox.tsx]]
- Message Hook: #[[file:client/src/app/dashboard/hooks/useMessages.ts]]
- Perplexity Service: #[[file:server/supabase/functions/_shared/perplexityService.ts]]
- Data Sources Panel: #[[file:client/src/app/dashboard/components/dataSources/DataSourcesSidePanel.tsx]]
- Data Sources API: #[[file:client/src/app/api/dataSources.ts]]
- Data Sources Hook: #[[file:client/src/app/dashboard/hooks/useDataSources.ts]]
- AI Integration: #[[file:.kiro/steering/ai-integration.md]]
- Widget System: #[[file:.kiro/steering/widget-system-documentation.md]]