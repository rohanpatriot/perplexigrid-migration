---
inclusion: always
---

# Perplexity API Modes and Use Cases Documentation

## Overview

PerplexiGrid leverages the Perplexity Sonar Pro API through four distinct operational modes, each optimized for specific use cases and performance requirements. This documentation provides comprehensive details on each mode, their selection logic, and optimization strategies.

## Perplexity Sonar Pro API Configuration

### API Integration Setup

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

**Key Capabilities:**
- **Advanced Reasoning**: Complex data analysis and pattern recognition
- **Web Search Integration**: Live data fetching from web sources
- **JSON Generation**: Structured output for dashboard widgets
- **Context Understanding**: Maintains conversation history and context
- **Multi-modal Processing**: Handles text, data, and structured inputs

## AI Operational Modes

### Mode f1: Full-Featured Dashboard Generation

**Purpose**: Complete dashboard creation from natural language prompts with comprehensive web data integration

**Core Features**:
- Support for 21+ widget types (charts, metrics, data displays, media)
- Live web data integration and external source discovery
- Multi-source data analysis and correlation
- Comprehensive visualizations with advanced chart types
- External data source discovery and integration

**Use Cases**:
```typescript
// Initial dashboard creation scenarios
"Create a comprehensive sales dashboard for Q4 2024"
"Build a financial analysis dashboard with revenue trends and forecasts"
"Generate a marketing performance overview with campaign metrics"
"Show me customer acquisition and retention analytics"
"Create a supply chain visibility dashboard with real-time data"
```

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

Widget Types: [21+ widget schemas with full validation]
Output format: { "widgets": [...], "message": "...", "sources": [...] }
`;
```

**Data Processing Workflow**:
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

**Performance Characteristics**:
- **Response Time**: 3-8 seconds (includes web data fetching)
- **Token Usage**: High (comprehensive prompts + web data)
- **Widget Complexity**: Full feature set available
- **Data Sources**: Unlimited external source integration

**Optimization Strategies**:
```typescript
// Context optimization for f1 mode
const optimizeF1Context = (payload: DashboardRequestPayload) => {
  // Limit structured data source size
  if (payload.structuredDataSource) {
    payload.structuredDataSource = truncateDataSource(
      payload.structuredDataSource, 
      15000 // Higher limit for f1 mode
    );
  }
  
  // Include comprehensive widget schemas
  return {
    ...payload,
    widgetTypes: FULL_WIDGET_SCHEMA,
    webDataEnabled: true
  };
};
```

### Mode l1: Lightweight Embedded Mode

**Purpose**: Fast, minimal dashboard generation for performance-critical applications and embedded systems

**Core Features**:
- Essential widgets only (LineChart, BarChart, PieChart, KPI, Table)
- No external data fetching (uses only provided data)
- ECharts optimized output for immediate rendering
- Minimal resource usage and fast response times
- Simplified validation and processing

**Use Cases**:
```typescript
// Quick data preview scenarios
"Show a simple chart of this sales data"
"Create a basic KPI widget for revenue"
"Generate a lightweight table view of the data"
"Display a quick bar chart comparison"
"Show key metrics in a minimal dashboard"
```

**System Prompt Structure**:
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

**Performance Characteristics**:
- **Response Time**: 1-3 seconds (no web data fetching)
- **Token Usage**: Low (minimal prompts)
- **Widget Complexity**: Essential widgets only
- **Data Sources**: User-provided data only

**Widget Type Restrictions**:
```typescript
const L1_ALLOWED_WIDGETS = [
  'LineChart',
  'BarChart', 
  'PieChart',
  'KPI',
  'Table'
] as const;

// Validation for l1 mode
const validateL1Widget = (widget: any): boolean => {
  return L1_ALLOWED_WIDGETS.includes(widget.type);
};
```

**Optimization Strategies**:
```typescript
// l1 mode optimization
const optimizeL1Context = (payload: DashboardRequestPayload) => {
  return {
    ...payload,
    widgetTypes: L1_WIDGET_SCHEMA,
    webDataEnabled: false,
    maxWidgets: 5, // Limit widget count
    structuredDataSource: truncateDataSource(payload.structuredDataSource, 5000)
  };
};
```

### Mode r1: Interactive Dashboard Updates

**Purpose**: Context-aware dashboard modifications based on conversation history and existing dashboard state

**Core Features**:
- Preserves existing widgets when appropriate
- Adds complementary visualizations based on context
- Maintains conversation continuity and user intent
- Intelligent widget selection and placement
- Context-aware data integration

**Use Cases**:
```typescript
// Follow-up and refinement scenarios
"Add a pie chart showing the breakdown by category"
"Include a trend analysis for the last 6 months"
"Show the data in a different visualization format"
"Add a table with detailed numbers below the chart"
"Include comparison with last year's data"
```

**System Prompt Structure**:
```typescript
const r1SystemPrompt = `
Context: You are modifying an existing dashboard based on follow-up prompts...

Chat history: {{chatHistory}}
Previous dashboard widgets: {{previousWidgetsJSON}}
User follow-up message: {{userMessage}}
Available user data sources: {{structuredDataSource}}

Instructions:
- Reinterpret original and follow-up prompt together
- Preserve, remove, or add widgets as appropriate
- Maintain dashboard coherence and user intent
`;
```

**Context Management**:
```typescript
interface R1Context {
  chatHistory: Message[];           // Previous conversation
  previousWidgets: Widget[];        // Current dashboard state
  structuredDataSources: any;       // Available data
  userQuery: string;               // New request
}

const buildR1Context = async (projectId: string): Promise<R1Context> => {
  const [chatHistory, currentWidgets, dataSources] = await Promise.all([
    MessageAPI.getAll(projectId),
    WidgetsAPI.getAll(projectId),
    DataSourcesAPI.getAll(projectId)
  ]);

  return {
    chatHistory: optimizeChatHistory(chatHistory),
    previousWidgets: currentWidgets,
    structuredDataSources: formatDataSources(dataSources),
    userQuery: newRequest
  };
};
```

**Dashboard State Management**:
```typescript
// Widget preservation logic
const preserveRelevantWidgets = (
  existingWidgets: Widget[],
  newRequest: string,
  context: R1Context
): Widget[] => {
  // Analyze which widgets are still relevant
  const relevantWidgets = existingWidgets.filter(widget => {
    return isWidgetRelevantToNewRequest(widget, newRequest, context);
  });
  
  return relevantWidgets;
};
```

**Performance Characteristics**:
- **Response Time**: 2-5 seconds (context processing + generation)
- **Token Usage**: Medium-High (includes conversation history)
- **Widget Complexity**: Full feature set available
- **Data Sources**: Existing + new sources as needed

### Mode r2: Focused Widget Refinement

**Purpose**: Precise modification of specific widgets with minimal dashboard disruption

**Core Features**:
- Surgical precision targeting of specific widgets
- Widget ID-based targeting and modification
- Structure preservation for unmodified widgets
- Minimal side effects on dashboard layout
- Focused editing capabilities

**Use Cases**:
```typescript
// Specific widget modification scenarios
"Change the line chart to a bar chart"
"Update the KPI value format to currency"
"Modify the table to show only top 10 rows"
"Change the pie chart colors to blue theme"
"Update the chart title and axis labels"
```

**System Prompt Structure**:
```typescript
const r2SystemPrompt = `
Context: The user wants to modify specific widget(s) from their dashboard...

Chat history: {{chatHistory}}
Current dashboard widgets: {{previousWidgetsJSON}}
Focused widget(s): {{focusedWidgetsData}}
User follow-up message: {{userMessage}}

Instructions:
- Identify widgets to be modified using provided identifiers
- Apply only changes that reflect user's intent
- Keep all other widgets completely unchanged
- Return full widget list with targeted updates
`;
```

**Widget Targeting System**:
```typescript
interface FocusedWidget {
  id: string;
  type: string;
  data: any;
  name: string;
}

const handleWidgetReference = (widgetId: string) => {
  const widget = getWidgetById(widgetId);
  setReferencedWidget({
    id: widget.id,
    type: widget.widget_type,
    data: widget.data,
    name: widget.name
  });
};
```

**Precision Editing Logic**:
```typescript
const applyFocusedEdits = (
  allWidgets: Widget[],
  focusedWidget: FocusedWidget,
  modifications: any
): Widget[] => {
  return allWidgets.map(widget => {
    if (widget.id === focusedWidget.id) {
      return {
        ...widget,
        data: applyModifications(widget.data, modifications)
      };
    }
    return widget; // Unchanged
  });
};
```

**Performance Characteristics**:
- **Response Time**: 1-3 seconds (focused processing)
- **Token Usage**: Low-Medium (targeted context)
- **Widget Complexity**: Single widget modifications
- **Data Sources**: Existing sources only

## Mode Selection Logic

### Automatic Mode Selection

```typescript
const selectAIMode = (
  userQuery: string,
  context: ConversationContext
): DashboardMode => {
  // First message or empty dashboard -> f1 (full generation)
  if (context.messages.length === 0 || context.currentWidgets.length === 0) {
    return "f1";
  }
  
  // Widget reference provided -> r2 (focused editing)
  if (context.referencedWidget) {
    return "r2";
  }
  
  // Performance-critical or embedded context -> l1 (lightweight)
  if (context.performanceMode || context.embeddedMode) {
    return "l1";
  }
  
  // Default for follow-up messages -> r1 (dashboard updates)
  return "r1";
};
```

### Manual Mode Override

```typescript
// Allow manual mode selection for specific use cases
interface ModeOverride {
  mode: DashboardMode;
  reason: string;
}

const applyModeOverride = (
  defaultMode: DashboardMode,
  override?: ModeOverride
): DashboardMode => {
  if (override) {
    console.log(`Mode override: ${defaultMode} -> ${override.mode} (${override.reason})`);
    return override.mode;
  }
  return defaultMode;
};
```

## Performance Optimization Strategies

### Context Size Management

```typescript
// Optimize context size based on mode
const optimizeContextByMode = (
  payload: DashboardRequestPayload,
  mode: DashboardMode
): DashboardRequestPayload => {
  const optimizers = {
    f1: optimizeF1Context,
    l1: optimizeL1Context,
    r1: optimizeR1Context,
    r2: optimizeR2Context
  };
  
  return optimizers[mode](payload);
};

// Chat history optimization
const optimizeChatHistory = (
  messages: Message[],
  mode: DashboardMode
): Message[] => {
  const limits = {
    f1: 15, // More context for complex generation
    l1: 5,  // Minimal context for speed
    r1: 10, // Moderate context for updates
    r2: 3   // Minimal context for focused edits
  };
  
  return messages.slice(-limits[mode]);
};
```

### Response Caching

```typescript
// Mode-specific caching strategies
const cacheResponse = (
  query: string,
  mode: DashboardMode,
  response: any
): void => {
  const ttl = {
    f1: 300,  // 5 minutes (complex generation)
    l1: 600,  // 10 minutes (simple, stable)
    r1: 180,  // 3 minutes (context-dependent)
    r2: 60    // 1 minute (specific edits)
  };
  
  const cacheKey = `${mode}-${hashQuery(query)}`;
  cache.set(cacheKey, response, ttl[mode]);
};
```

### Token Usage Optimization

```typescript
// Monitor and optimize token usage by mode
const trackTokenUsage = (
  mode: DashboardMode,
  promptTokens: number,
  completionTokens: number
): void => {
  const usage = {
    mode,
    promptTokens,
    completionTokens,
    totalTokens: promptTokens + completionTokens,
    timestamp: Date.now()
  };
  
  // Log for optimization analysis
  console.log(`Token usage [${mode}]:`, usage);
  
  // Alert on high usage
  if (usage.totalTokens > TOKEN_LIMITS[mode]) {
    console.warn(`High token usage for mode ${mode}: ${usage.totalTokens}`);
  }
};

const TOKEN_LIMITS = {
  f1: 8000,  // High limit for comprehensive generation
  l1: 2000,  // Low limit for lightweight mode
  r1: 5000,  // Medium limit for updates
  r2: 3000   // Low-medium limit for focused edits
} as const;
```

## Error Handling and Fallback Strategies

### Mode-Specific Error Handling

```typescript
const handleModeError = (
  error: any,
  mode: DashboardMode,
  originalQuery: string
): any => {
  console.error(`Error in mode ${mode}:`, error);
  
  const fallbackStrategies = {
    f1: () => retryWithMode("l1", originalQuery), // Fallback to lightweight
    l1: () => provideErrorMessage("Unable to process request in lightweight mode"),
    r1: () => retryWithMode("f1", originalQuery), // Fallback to full generation
    r2: () => provideErrorMessage("Unable to modify specific widget")
  };
  
  return fallbackStrategies[mode]();
};
```

### Graceful Degradation

```typescript
const gracefulDegradation = (
  mode: DashboardMode,
  error: any
): DashboardMode => {
  const degradationPath = {
    f1: "l1", // Full -> Lightweight
    l1: null, // No further degradation
    r1: "l1", // Update -> Lightweight
    r2: "r1"  // Focused -> Update
  };
  
  const fallbackMode = degradationPath[mode];
  if (fallbackMode) {
    console.log(`Degrading from ${mode} to ${fallbackMode} due to error`);
    return fallbackMode as DashboardMode;
  }
  
  throw error; // No fallback available
};
```

## Mode Comparison Matrix

| Feature | f1 (Full) | l1 (Lightweight) | r1 (Updates) | r2 (Focused) |
|---------|-----------|------------------|--------------|--------------|
| **Widget Types** | 21+ types | 5 essential | 21+ types | All types |
| **Web Data** | ✅ Yes | ❌ No | ✅ Yes | ❌ No |
| **Response Time** | 3-8s | 1-3s | 2-5s | 1-3s |
| **Token Usage** | High | Low | Medium-High | Low-Medium |
| **Context Size** | Large | Minimal | Medium | Small |
| **Use Case** | Initial creation | Quick previews | Dashboard updates | Widget edits |
| **Complexity** | High | Low | Medium | Low |
| **Caching TTL** | 5 min | 10 min | 3 min | 1 min |

## Best Practices

### Mode Selection Guidelines

1. **Use f1 for**:
   - Initial dashboard creation
   - Complex data analysis requests
   - Multi-source data integration
   - Comprehensive visualizations

2. **Use l1 for**:
   - Quick data previews
   - Performance-critical applications
   - Embedded systems
   - Simple visualizations

3. **Use r1 for**:
   - Follow-up requests
   - Dashboard enhancements
   - Adding complementary widgets
   - Context-aware modifications

4. **Use r2 for**:
   - Specific widget modifications
   - Precise edits
   - Styling changes
   - Single widget updates

### Performance Optimization

1. **Context Management**:
   - Limit chat history based on mode
   - Truncate large data sources appropriately
   - Use mode-specific token limits

2. **Caching Strategy**:
   - Implement mode-specific TTL values
   - Cache based on query + mode combination
   - Clear cache on data source changes

3. **Error Recovery**:
   - Implement fallback mode chains
   - Provide meaningful error messages
   - Log performance metrics for optimization

## Reference Files

- **Perplexity Service**: #[[file:server/supabase/functions/_shared/perplexityService.ts]]
- **Type Definitions**: #[[file:server/supabase/functions/_shared/types.ts]]
- **Edge Function**: #[[file:server/supabase/functions/call-perplexity/index.ts]]
- **Message Handling**: #[[file:client/src/app/dashboard/hooks/useMessages.ts]]
- **Chat Interface**: #[[file:client/src/app/dashboard/components/chat/ChatBox.tsx]]
- **AI Integration Guidelines**: #[[file:.kiro/steering/ai-integration.md]]
- **Dashboard Creation Workflow**: #[[file:.kiro/steering/ai-dashboard-creation-workflow.md]]