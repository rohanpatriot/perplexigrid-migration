---
inclusion: always
---

# Prompt Engineering and Optimization Documentation

## Overview

PerplexiGrid's AI system relies on sophisticated prompt engineering to transform natural language queries into structured dashboard configurations. This documentation covers system prompt templates, optimization strategies, JSON schema validation, and response formatting techniques.

## System Prompt Architecture

### Template-Based Prompt Construction

The system uses dynamic template replacement to build context-aware prompts:

```typescript
// Dynamic prompt construction
const buildSystemPrompt = (
  mode: DashboardMode,
  payload: DashboardRequestPayload
): string => {
  const basePrompt = systemPrompts[mode];
  
  let formattedPrompt = basePrompt
    .replace("{{userMessage}}", payload.query || "")
    .replace(
      "{{structuredDataSource}}", 
      JSON.stringify(payload.structuredDataSource || "NONE", null, 2)
    );

  // Add context for iterative modes
  if (mode === "r1" || mode === "r2") {
    formattedPrompt = formattedPrompt
      .replace(
        "{{previousWidgetsJSON}}", 
        JSON.stringify(payload.previousWidgetsJSON || "NONE", null, 2)
      )
      .replace(
        "{{chatHistory}}", 
        JSON.stringify(payload.chatHistory || "NONE", null, 2)
      );
  }

  // Add focused widget context for r2 mode
  if (mode === "r2") {
    formattedPrompt = formattedPrompt
      .replace(
        "{{focusedWidgetsData}}", 
        JSON.stringify(payload.focusedWidgetsData || "NONE", null, 2)
      );
  }

  return formattedPrompt;
};
```

### Template Variables and Context Injection

```typescript
interface PromptTemplate {
  userMessage: string;              // Current user query
  structuredDataSource: any;        // Available data sources
  chatHistory?: Message[];          // Conversation context (r1, r2)
  previousWidgetsJSON?: Widget[];   // Current dashboard state (r1, r2)
  focusedWidgetsData?: Widget;      // Target widget for editing (r2)
}

// Template variable validation
const validateTemplateVariables = (template: PromptTemplate): boolean => {
  const required = ['userMessage', 'structuredDataSource'];
  return required.every(key => template[key] !== undefined);
};
```
## Mode-Spe
cific System Prompts

### f1 Mode: Full-Featured Dashboard Generation

```typescript
const f1SystemPrompt = `
Context: You are an AI assistant helping to generate dynamic, interactive analytics dashboards based on natural language prompts. The user is building dashboards with editable widgets including charts, single-value metrics, and textual insights. You need to return ONLY the JSON, with no commentary or explanation.

User message: {{userMessage}}

Available user data sources:
{{structuredDataSource}}

Instructions:
- Interpret the user message as a data analysis request.
- If data is missing or incomplete, fetch live data from the web using available tools.
- Merge or compare user-uploaded data with any live data when relevant.
- If the user message is vague, non-informative (e.g. "ok", "yes", "continue", "go on"), or not actionable, DO NOT generate a plan. Instead, respond with a friendly message asking for clarification or a specific goal.
- Generate a JSON object with three top-level keys:
  - "widgets": An array of widgets (see schema below)
  - "message": A short message string to display to the user
  - "sources": An array of strings (URLs) showing the origin of live data

Widget Types and Schemas:
[COMPREHENSIVE_WIDGET_SCHEMAS]

Validation Rules:
- ALL numeric values must be numbers (not strings)
- ALL chart series must include both name and data
- Table rows must be valid key/value objects matching column names
- Titles are REQUIRED for every widget
- Always include the widget type
- Image src must be a valid URL or file path
- Timeline dates must follow YYYY-MM-DD format
- WordCloud value = importance or frequency
- Bubble r = bubble size (radius)
- Treemap may have nested children
- Progress value should be a number between 0-100 if percent, or any number with label
- OMIT any invalid or unstructured widgets — DO NOT guess

Output format (JSON object only):
{
  "widgets": [...],
  "message": "...",
  "sources": ["https://...", "https://..."]
}
`;
```

**f1 Prompt Optimization Strategies**:

```typescript
const optimizeF1Prompt = (basePrompt: string, context: any): string => {
  // Add data source context
  if (context.dataSources && context.dataSources.length > 0) {
    basePrompt += `\n\nAvailable data sources:\n${
      context.dataSources.map((ds: any) => `- ${ds.name}: ${ds.path}`).join('\n')
    }`;
  }
  
  // Add domain-specific guidance
  if (context.domain) {
    basePrompt += `\n\nDomain context: ${context.domain}`;
  }
  
  return basePrompt;
};
```

### l1 Mode: Lightweight Embedded System

```typescript
const l1SystemPrompt = `
Context: You are a real-time dashboard generator for a lightweight embedded system that uses Apache ECharts in a React app. The user gives a natural language prompt, and your job is to generate a minimal, valid, structured JSON response that can be rendered immediately by the frontend.

User message: {{userMessage}}

Available user data sources:
{{structuredDataSource}}

Instructions:
- Interpret the user's intent as a data visualization task.
- Use only the provided structured data. Do NOT fetch external sources in this mode.
- Output only essential widgets that are lightweight and renderable with Apache ECharts.
- All numeric values MUST be actual numbers (not strings).
- Provide a valid JSON object with exactly these fields:
    - "widgets": Array of valid widget objects (see allowed types below)
    - "message": Short human-readable summary of what's displayed
    - "sources": Always an empty array in this mode []

Allowed widget types:
- LineChart: { xAxis: string[], series: { name: string, data: number[] }[] }
- BarChart: { title: string, categories: string[], series: { name: string, data: number[] }[] }
- PieChart: { title: string, labels: string[], values: number[] }
- KPI: { title: string, value: number, trend?: number }
- Table: { title: string, columns: string[], rows: Record<string, string | number | boolean | null>[] }

ECharts compatibility:
- Charts must use proper xAxis/series/category structure suitable for Apache ECharts.
- Avoid nesting, deeply recursive structures, or complex widget combinations.

Output format (JSON object only):
{
  "widgets": [...],
  "message": "...",
  "sources": []
}
`;
```##
 JSON Schema Validation and Response Formatting

### Widget Schema Definitions

```typescript
// Comprehensive widget type definitions
interface WidgetTypeMap {
  // Basic Chart Widgets
  LineChart: {
    title?: string;
    xAxis: string[];
    series: { name: string; data: number[] }[];
  };
  
  BarChart: {
    title: string;
    categories: string[];
    series: { name: string; data: number[] }[];
  };
  
  PieChart: {
    title: string;
    labels: string[];
    values: number[];
  };
  
  // Advanced Chart Widgets
  HeatMap: {
    title: string;
    xLabels: string[];
    yLabels: string[];
    data: number[][];
  };
  
  WordCloud: {
    title: string;
    words: { text: string; value: number }[];
  };
  
  // Metric Widgets
  KPI: {
    title: string;
    value: number;
    trend?: number;
  };
  
  // Data Display Widgets
  Table: {
    title: string;
    columns: string[];
    rows: Record<string, string | number | boolean | null>[];
  };
  
  // Media Widgets
  Text: {
    title: string;
    content: string;
  };
  
  Image: {
    title: string;
    src: string;
    alt?: string;
  };
  
  Timeline: {
    title: string;
    events: { date: string; label: string }[];
  };
}
```

### Schema Validation Implementation

```typescript
// Widget validation system
const validateWidgetSchema = <T extends keyof WidgetTypeMap>(
  widget: any,
  type: T
): widget is { type: T; data: WidgetTypeMap[T] } => {
  const validators: Record<keyof WidgetTypeMap, (data: any) => boolean> = {
    LineChart: (data) => {
      return Array.isArray(data.xAxis) && 
             Array.isArray(data.series) &&
             data.series.every((s: any) => 
               typeof s.name === 'string' && 
               Array.isArray(s.data) &&
               s.data.every((v: any) => typeof v === 'number')
             );
    },
    
    BarChart: (data) => {
      return typeof data.title === 'string' &&
             Array.isArray(data.categories) &&
             Array.isArray(data.series) &&
             data.series.every((s: any) => 
               typeof s.name === 'string' && 
               Array.isArray(s.data)
             );
    },
    
    PieChart: (data) => {
      return typeof data.title === 'string' &&
             Array.isArray(data.labels) &&
             Array.isArray(data.values) &&
             data.labels.length === data.values.length &&
             data.values.every((v: any) => typeof v === 'number');
    },
    
    KPI: (data) => {
      return typeof data.title === 'string' &&
             typeof data.value === 'number' &&
             (data.trend === undefined || typeof data.trend === 'number');
    },
    
    Table: (data) => {
      return typeof data.title === 'string' &&
             Array.isArray(data.columns) &&
             Array.isArray(data.rows) &&
             data.rows.every((row: any) => 
               typeof row === 'object' && row !== null
             );
    },
    
    // Add validators for all widget types...
  };
  
  const validator = validators[type];
  return validator && validator(widget.data);
};
```

### Response Format Validation

```typescript
interface AIResponse {
  widgets: Array<{
    type: keyof WidgetTypeMap;
    data: any;
    name?: string;
  }>;
  message: string;
  sources: string[];
}

// Response validation
const validateAIResponse = (response: any): response is AIResponse => {
  // Check top-level structure
  if (!response || typeof response !== 'object') {
    return false;
  }
  
  // Validate widgets array
  if (!Array.isArray(response.widgets)) {
    return false;
  }
  
  // Validate each widget
  for (const widget of response.widgets) {
    if (!widget.type || !widget.data) {
      return false;
    }
    
    if (!validateWidgetSchema(widget, widget.type)) {
      console.warn(`Invalid widget schema for type ${widget.type}:`, widget.data);
      return false;
    }
  }
  
  // Validate message
  if (typeof response.message !== 'string') {
    return false;
  }
  
  // Validate sources
  if (!Array.isArray(response.sources)) {
    return false;
  }
  
  return true;
};
```### Da
ta Type Conversion and Sanitization

```typescript
// Ensure numeric values are properly typed
const sanitizeWidgetData = (widget: any): any => {
  const sanitized = { ...widget };
  
  // Convert string numbers to actual numbers
  if (sanitized.data.series) {
    sanitized.data.series = sanitized.data.series.map((series: any) => ({
      ...series,
      data: series.data.map((value: any) => {
        if (typeof value === 'string' && !isNaN(Number(value))) {
          return Number(value);
        }
        return value;
      })
    }));
  }
  
  // Handle direct value arrays (PieChart, etc.)
  if (sanitized.data.values && Array.isArray(sanitized.data.values)) {
    sanitized.data.values = sanitized.data.values.map((value: any) => {
      if (typeof value === 'string' && !isNaN(Number(value))) {
        return Number(value);
      }
      return value;
    });
  }
  
  // Handle KPI values
  if (sanitized.data.value !== undefined) {
    if (typeof sanitized.data.value === 'string' && !isNaN(Number(sanitized.data.value))) {
      sanitized.data.value = Number(sanitized.data.value);
    }
  }
  
  return sanitized;
};
```

## Prompt Optimization Techniques

### Context Size Optimization

```typescript
// Optimize context size based on mode and constraints
const optimizeContextSize = (
  payload: DashboardRequestPayload,
  mode: DashboardMode
): DashboardRequestPayload => {
  const optimized = { ...payload };
  
  // Mode-specific context limits
  const contextLimits = {
    f1: { chatHistory: 15, dataSourceSize: 15000 },
    l1: { chatHistory: 5, dataSourceSize: 5000 },
    r1: { chatHistory: 10, dataSourceSize: 10000 },
    r2: { chatHistory: 3, dataSourceSize: 8000 }
  };
  
  const limits = contextLimits[mode];
  
  // Truncate chat history
  if (optimized.chatHistory && Array.isArray(optimized.chatHistory)) {
    optimized.chatHistory = optimized.chatHistory.slice(-limits.chatHistory);
  }
  
  // Truncate data sources
  if (optimized.structuredDataSource) {
    const dataStr = JSON.stringify(optimized.structuredDataSource);
    if (dataStr.length > limits.dataSourceSize) {
      optimized.structuredDataSource = truncateDataSource(
        optimized.structuredDataSource,
        limits.dataSourceSize
      );
    }
  }
  
  return optimized;
};

// Data source truncation with structure preservation
const truncateDataSource = (dataSource: any, maxSize: number): any => {
  const dataStr = JSON.stringify(dataSource);
  if (dataStr.length <= maxSize) {
    return dataSource;
  }
  
  // Preserve structure while reducing content
  if (Array.isArray(dataSource)) {
    const itemSize = Math.floor(maxSize / dataSource.length);
    return dataSource.map(item => 
      truncateDataSource(item, itemSize)
    ).slice(0, Math.floor(maxSize / 100)); // Rough estimate
  }
  
  if (typeof dataSource === 'object' && dataSource !== null) {
    const truncated: any = {};
    const keys = Object.keys(dataSource);
    const keySize = Math.floor(maxSize / keys.length);
    
    for (const key of keys.slice(0, Math.floor(maxSize / 200))) {
      truncated[key] = truncateDataSource(dataSource[key], keySize);
    }
    
    return truncated;
  }
  
  // Truncate strings
  if (typeof dataSource === 'string') {
    return dataSource.slice(0, Math.min(maxSize, 1000));
  }
  
  return dataSource;
};
```

### Token Usage Optimization

```typescript
// Monitor and optimize token usage
interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  mode: DashboardMode;
  timestamp: number;
}

const trackTokenUsage = (usage: TokenUsage): void => {
  // Log usage for analysis
  console.log(`Token usage [${usage.mode}]:`, {
    prompt: usage.promptTokens,
    completion: usage.completionTokens,
    total: usage.totalTokens
  });
  
  // Store for optimization analysis
  tokenUsageHistory.push(usage);
  
  // Alert on high usage
  const limits = {
    f1: 8000,
    l1: 2000,
    r1: 5000,
    r2: 3000
  };
  
  if (usage.totalTokens > limits[usage.mode]) {
    console.warn(`High token usage for mode ${usage.mode}: ${usage.totalTokens}/${limits[usage.mode]}`);
  }
};

// Optimize prompts based on usage patterns
const optimizePromptForTokens = (
  prompt: string,
  mode: DashboardMode,
  targetTokens: number
): string => {
  const currentTokens = estimateTokenCount(prompt);
  
  if (currentTokens <= targetTokens) {
    return prompt;
  }
  
  // Reduce prompt size while preserving essential information
  const reductionStrategies = [
    removeExcessiveWhitespace,
    abbreviateRepeatedInstructions,
    simplifyExamples,
    removeOptionalGuidance
  ];
  
  let optimizedPrompt = prompt;
  for (const strategy of reductionStrategies) {
    optimizedPrompt = strategy(optimizedPrompt);
    if (estimateTokenCount(optimizedPrompt) <= targetTokens) {
      break;
    }
  }
  
  return optimizedPrompt;
};

// Token estimation (rough approximation)
const estimateTokenCount = (text: string): number => {
  // Rough estimate: 1 token ≈ 4 characters for English text
  return Math.ceil(text.length / 4);
};
```## Response
 Processing and Validation

### JSON Parsing Pipeline

```typescript
// Robust JSON parsing with error recovery
const parseAIResponse = (rawResponse: string): AIResponse | null => {
  try {
    // Clean the response
    let cleaned = rawResponse.trim();
    
    // Remove markdown code blocks
    cleaned = cleaned.replace(/```json\s*/g, '');
    cleaned = cleaned.replace(/```\s*$/g, '');
    
    // Remove any text before the JSON
    const jsonStart = cleaned.indexOf('{');
    if (jsonStart > 0) {
      cleaned = cleaned.substring(jsonStart);
    }
    
    // Remove any text after the JSON
    const jsonEnd = cleaned.lastIndexOf('}');
    if (jsonEnd > 0) {
      cleaned = cleaned.substring(0, jsonEnd + 1);
    }
    
    // Parse JSON
    const parsed = JSON.parse(cleaned);
    
    // Validate structure
    if (!validateAIResponse(parsed)) {
      console.error('Invalid AI response structure:', parsed);
      return null;
    }
    
    // Sanitize data types
    if (parsed.widgets) {
      parsed.widgets = parsed.widgets.map(sanitizeWidgetData);
    }
    
    return parsed;
  } catch (error) {
    console.error('Failed to parse AI response:', error);
    console.error('Raw response:', rawResponse);
    return null;
  }
};
```

### Fallback Response Generation

```typescript
// Generate fallback responses for parsing failures
const generateFallbackResponse = (
  originalQuery: string,
  error: any
): AIResponse => {
  return {
    widgets: [],
    message: `I encountered an issue processing your request: "${originalQuery}". Please try rephrasing your query or being more specific about what you'd like to see.`,
    sources: []
  };
};

// Partial response recovery
const recoverPartialResponse = (
  rawResponse: string,
  originalQuery: string
): AIResponse => {
  // Try to extract message even if JSON parsing fails
  const messageMatch = rawResponse.match(/"message":\s*"([^"]+)"/);
  const message = messageMatch ? messageMatch[1] : 
    `I processed your request but encountered formatting issues. Please try again.`;
  
  return {
    widgets: [],
    message,
    sources: []
  };
};
```

## Best Practices and Guidelines

### Prompt Engineering Best Practices

1. **Clarity and Specificity**:
   - Use clear, unambiguous instructions
   - Specify exact output formats
   - Provide concrete examples
   - Define validation criteria explicitly

2. **Context Management**:
   - Include relevant context without overwhelming
   - Use template variables for dynamic content
   - Optimize context size based on mode
   - Preserve essential information

3. **Error Prevention**:
   - Include validation checklists
   - Specify common error patterns to avoid
   - Provide fallback instructions
   - Use structured reasoning processes

4. **Performance Optimization**:
   - Monitor token usage and response times
   - Implement adaptive optimization
   - Use mode-specific optimizations
   - Cache successful patterns

### Schema Design Guidelines

1. **Type Safety**:
   - Define strict TypeScript interfaces
   - Validate all data types
   - Convert string numbers to numbers
   - Handle optional fields properly

2. **Extensibility**:
   - Design schemas for future widget types
   - Use consistent naming conventions
   - Support optional enhancement fields
   - Maintain backward compatibility

3. **Validation**:
   - Implement comprehensive validation
   - Provide clear error messages
   - Support partial validation recovery
   - Log validation failures for analysis

## Reference Files

- **Perplexity Service**: #[[file:server/supabase/functions/_shared/perplexityService.ts]]
- **Type Definitions**: #[[file:server/supabase/functions/_shared/types.ts]]
- **Edge Function**: #[[file:server/supabase/functions/call-perplexity/index.ts]]
- **Widget Utilities**: #[[file:client/src/app/dashboard/components/widgets/util/WidgetUtil.ts]]
- **Message Processing**: #[[file:client/src/app/dashboard/hooks/useMessages.ts]]
- **AI Integration**: #[[file:.kiro/steering/ai-integration.md]]
- **Perplexity API Modes**: #[[file:.kiro/steering/perplexity-api-modes-documentation.md]]
- **Dashboard Creation Workflow**: #[[file:.kiro/steering/ai-dashboard-creation-workflow.md]]