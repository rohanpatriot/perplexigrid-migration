---
inclusion: always
---

# AI Integration Guidelines

## Perplexity Sonar API Configuration

### API Setup
```typescript
// Edge function configuration
const PPLX_API_KEY = Deno.env.get("PPLX_API_KEY");

const response = await fetch("https://api.perplexity.ai/chat/completions", {
  method: "POST",
  headers: {
    accept: "application/json",
    "content-type": "application/json",
    Authorization: `Bearer ${PPLX_API_KEY}`,
  },
  body: JSON.stringify({
    model: "sonar-pro",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userQuery },
    ],
  }),
});
```

### Model Selection: Sonar Pro
- **Advanced Reasoning**: Complex data analysis capabilities
- **Web Search Integration**: Live data fetching from web sources
- **JSON Generation**: Structured output for dashboard widgets
- **Context Understanding**: Maintains conversation history and context

## AI Operational Modes

### Mode f1: Full-Featured Dashboard Generation
**Purpose**: Complete dashboard creation from natural language prompts

**Features**:
- 25+ widget types support
- Live web data integration
- Multi-source data analysis
- Comprehensive visualizations

**Use Cases**:
```typescript
// Initial dashboard creation
"Create a sales dashboard for Q4 2024"
"Build a financial analysis with revenue trends"
"Generate a marketing performance overview"
```

### Mode l1: Lightweight Embedded Mode
**Purpose**: Fast, minimal dashboard generation for performance-critical applications

**Features**:
- Essential widgets only (LineChart, BarChart, PieChart, KPI, Table)
- No external data fetching
- ECharts optimized output
- Minimal resource usage

**Use Cases**:
```typescript
// Quick data previews
"Show a simple chart of this data"
"Create a basic KPI widget"
"Generate a lightweight table view"
```

### Mode r1: Interactive Dashboard Updates
**Purpose**: Context-aware dashboard modifications based on conversation history

**Features**:
- Preserves existing widgets when appropriate
- Adds complementary visualizations
- Maintains conversation continuity
- Intelligent widget selection

**Use Cases**:
```typescript
// Follow-up requests
"Add a pie chart showing the breakdown"
"Include a trend analysis"
"Show the data in a different format"
```

### Mode r2: Focused Widget Refinement
**Purpose**: Precise modification of specific widgets

**Features**:
- Surgical precision targeting
- Minimal dashboard disruption
- Widget ID-based targeting
- Structure preservation

**Use Cases**:
```typescript
// Specific widget modifications
"Change the chart type to bar chart"
"Update the color scheme"
"Modify the data range"
```

## Prompt Engineering System

### Dynamic Prompt Construction
```typescript
// Template-based prompt building
let formattedPrompt = systemPrompt
  .replace("{{userMessage}}", query || "")
  .replace("{{structuredDataSource}}", JSON.stringify(structuredDataSource || "NONE", null, 2));

if (mode === "r1" || mode === "r2") {
  formattedPrompt = formattedPrompt
    .replace("{{previousWidgetsJSON}}", JSON.stringify(previousWidgetsJSON || "NONE", null, 2))
    .replace("{{chatHistory}}", JSON.stringify(chatHistory || "NONE", null, 2));
}
```

### System Prompt Templates
```typescript
const systemPrompts = {
  f1: `Context: You are an AI assistant helping to generate dynamic, interactive analytics dashboards...`,
  l1: `Context: You are a real-time dashboard generator for a lightweight embedded system...`,
  r1: `Context: You are modifying an existing dashboard based on follow-up prompts...`,
  r2: `Context: The user wants to modify specific widget(s) from their dashboard...`
};
```

## Widget Schema Validation

### Widget Type Definitions
```typescript
interface WidgetTypeMap {
  LineChart: { xAxis: string[]; series: { name: string; data: number[] }[] };
  BarChart: { title: string; categories: string[]; series: { name: string; data: number[] }[] };
  PieChart: { title: string; labels: string[]; values: number[] };
  KPI: { title: string; value: number; trend?: number };
  Table: { title: string; columns: string[]; rows: Record<string, any>[] };
  // ... 20+ more widget types
}
```

### Validation Rules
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
```

## Context Management

### Conversation State Handling
```typescript
interface ConversationContext {
  projectId: string;
  chatHistory: Message[];
  currentWidgets: Widget[];
  dataSources: DataSource[];
  referencedWidget?: { id: string };
}

const buildConversationContext = async (projectId: string): Promise<ConversationContext> => {
  const [chatHistory, currentWidgets, dataSources] = await Promise.all([
    MessageAPI.getAll(projectId),
    WidgetsAPI.getAll(projectId),
    DataSourcesAPI.getAll(projectId)
  ]);

  return { projectId, chatHistory, currentWidgets, dataSources };
};
```

### Chat History Optimization
```typescript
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

## Response Processing

### JSON Parsing & Validation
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
    return { message: responseData, widgets: [], sources: [] };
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
  
  return widget;
};
```

## Error Handling & Recovery

### API Error Handling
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
    message: "An error occurred while processing your request.",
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
  
  // Provide helpful error message
  return {
    message: `I couldn't process that request. Try being more specific about what kind of visualization you'd like to see.`,
    widgets: [],
    sources: []
  };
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
```

## Integration Flow

### Complete AI Processing Pipeline
```typescript
// 1. Receive user query
const userQuery = "Create a sales dashboard";

// 2. Build context
const context = await buildConversationContext(projectId);

// 3. Select appropriate mode
const mode = selectAIMode(userQuery, context);

// 4. Format prompt
const prompt = formatPrompt(mode, userQuery, context);

// 5. Call Perplexity API
const response = await callPerplexityAPI(prompt);

// 6. Process and validate response
const processedResponse = await processAPIResponse(response);

// 7. Save widgets and update database
await saveWidgetsToDatabase(processedResponse.widgets, projectId);
```

## Reference Files
- AI Service: #[[file:server/supabase/functions/_shared/perplexityService.ts]]
- Message Handling: #[[file:client/src/app/dashboard/hooks/useMessages.ts]]
- Chat Interface: #[[file:client/src/app/dashboard/components/chat/ChatBox.tsx]]
- Type Definitions: #[[file:server/supabase/functions/_shared/types.ts]]