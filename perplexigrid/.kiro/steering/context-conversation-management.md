---
inclusion: always
---

# Context Management and Conversation Flow Documentation

## Overview

PerplexiGrid's AI system maintains sophisticated context management to enable natural, conversational interactions while preserving dashboard state and user intent across multiple exchanges.

## Conversation State Architecture

### Core State Management

```typescript
interface ConversationState {
  messages: Message[];              // Complete chat history
  referencedWidget: {              // Currently referenced widget
    id: string;
  } | null;
  loading: boolean;                // Message processing state
  dashboardLoading: boolean;       // Widget generation state
  error: string | null;           // Error state
  returnOnlyMessage: boolean;     // Response type flag
}

interface Message {
  sender: "user" | "system";       // Message origin
  text: string;                    // Message content (cleaned for display)
}
```## Ch
at History Management

### Message Retrieval and Formatting

```typescript
// Fetch and format messages for display
const fetchMessages = useCallback(async () => {
  if (!projectId) return;

  setLoading(true);
  setError(null);

  try {
    const messagesData = await MessageAPI.getAll(projectId);
    const formattedMessages = messagesData.map((msg) => ({
      sender: msg.from_user ? "user" : "system",
      // Clean AI messages for display only
      text: msg.from_user
        ? msg.message
        : cleanAIResponseForDisplay(msg.message),
    }));
    setMessages(formattedMessages);
  } catch (err) {
    setError("Error fetching messages");
    console.error("Error fetching messages:", err);
  } finally {
    setLoading(false);
  }
}, [projectId]);
```

### AI Response Cleaning for Display

```typescript
// Function to clean AI response text for display only
const cleanAIResponseForDisplay = (text: string): string => {
  let cleaned = text;

  // Remove any ```json blocks (complete or incomplete)
  cleaned = cleaned.replace(/```json[\s\S]*?```/g, "");
  cleaned = cleaned.replace(/```json[\s\S]*$/g, "");

  // Remove standalone ```json or ``` markers
  cleaned = cleaned.replace(/```json/g, "");
  cleaned = cleaned.replace(/```/g, "");

  // Remove JSON fragments that start with array/object patterns
  cleaned = cleaned.replace(/^\s*\]\s*\}[\s\S]*$/g, "");
  cleaned = cleaned.replace(/\]\s*\}[\s\S]*$/g, "");

  // Remove incomplete JSON objects/arrays
  cleaned = cleaned.replace(/\{[^}]*"[^"]*"[^}]*$/g, "");
  cleaned = cleaned.replace(/^[^{]*\{[\s\S]*$/g, "");

  // Remove any line that looks like JSON property definitions
  cleaned = cleaned.replace(/.*"[^"]*":\s*[^,}\]]*[,}\]]?.*/g, "");

  // Clean up multiple whitespace and trim
  cleaned = cleaned.replace(/\s+/g, " ").trim();

  return cleaned;
};
```

### Context Optimization for AI Processing

```typescript
// Optimize chat history for AI context
const optimizeChatHistory = (
  messages: Message[],
  mode: DashboardMode,
  maxTokens: number = 4000
): Message[] => {
  const limits = {
    f1: 15, // More context for complex generation
    l1: 5,  // Minimal context for speed
    r1: 10, // Moderate context for updates
    r2: 3   // Minimal context for focused edits
  };
  
  const limit = limits[mode];
  
  // Keep recent messages and important context
  const recentMessages = messages.slice(-limit);
  
  // Filter for important messages containing key terms
  const importantMessages = messages.filter(msg => 
    msg.text.toLowerCase().includes("dashboard") || 
    msg.text.toLowerCase().includes("widget") ||
    msg.text.toLowerCase().includes("chart") ||
    msg.text.toLowerCase().includes("data")
  ).slice(-Math.floor(limit / 2));
  
  // Combine and deduplicate
  const combinedMessages = [...new Set([...importantMessages, ...recentMessages])];
  
  // Ensure we don't exceed token limits
  let totalLength = 0;
  const optimizedMessages = [];
  
  for (const message of combinedMessages.reverse()) {
    const messageLength = message.text.length;
    if (totalLength + messageLength > maxTokens) {
      break;
    }
    optimizedMessages.unshift(message);
    totalLength += messageLength;
  }
  
  return optimizedMessages;
};
```## W
idget Referencing and Focused Editing

### Widget Reference System

```typescript
interface ReferencedWidget {
  id: string;
  name?: string;
  type?: string;
}

// Widget referencing for focused editing
const handleWidgetReference = (widgetId: string) => {
  setReferencedWidget({ id: widgetId });
  // Next message will include this widget as context
};

// Clear reference after message is sent
const clearWidgetReference = () => {
  setReferencedWidget(null);
};
```

### Focused Widget Context Building

```typescript
// Build focused widget context for r2 mode
const buildFocusedWidgetContext = async (
  widgetId: string,
  projectId: string
): Promise<any> => {
  try {
    const widget = await API.widgets.getById(widgetId);
    if (!widget) {
      throw new Error(`Widget ${widgetId} not found`);
    }
    
    return {
      id: widget.id,
      type: widget.widget_type,
      name: widget.name,
      data: widget.data,
      position: widget.position
    };
  } catch (error) {
    console.error('Failed to build focused widget context:', error);
    return null;
  }
};
```

### Widget Reference UI Integration

```typescript
// Chat box with widget reference display
const ChatBox: React.FC<ChatBoxProps> = ({ 
  value, 
  onChange, 
  onSend, 
  disabledSend,
  referencedWidget,
  getWidget,
}) => {
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
      {referencedWidget && (
        <Box sx={{ px: 1 }}>
          <Chip
            label={getWidget ? `Referenced: ${getWidget(referencedWidget.id)}` : 'Widget Referenced'}
            size="small"
            color="primary"
            variant="outlined"
            onDelete={() => setReferencedWidget(null)}
          />
        </Box>
      )}
      <Box sx={{ display: "flex", alignItems: "end" }}>
        <TextField
          fullWidth
          placeholder="Type a message..."
          variant="outlined"
          size="small"
          disabled={disabledSend}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          multiline
          minRows={1}
          maxRows={10}
        />
        <IconButton
          color="primary"
          onClick={() => {
            onSend(value);
            onChange(""); 
          }}          
          disabled={!value.trim() || disabledSend}
          sx={{ ml: 1 }}
        >
          <SendIcon />
        </IconButton>
      </Box>
    </Box>
  );
};
```##
 Conversation Flow Optimization

### Message Processing Pipeline

```typescript
// Complete message processing workflow
const handleSendMessage = async (message: string) => {
  if (!projectId || !message.trim()) return;

  setLoading(true);
  setDashboardLoading(true);
  setError(null);

  try {
    // 1. Save user message with reference context
    await saveUserMessage(message, projectId);

    // 2. Get structured data sources
    const structuredData = await getStructuredData(projectId);

    // 3. Determine AI mode based on conversation state
    const isFirstMessage = messages.length === 0;
    const mode = determineAIMode(isFirstMessage, referencedWidget);

    // 4. Build context for AI processing
    const context = await buildAIContext(mode, projectId, message);

    // 5. Call Edge Function with optimized context
    const response = await callEdgeFunction(
      message,
      structuredData,
      context,
      mode,
      projectId
    );

    // 6. Process and validate AI response
    const processedResponse = await processAIResponse(response);

    // 7. Save widgets if generated
    if (processedResponse.widgets && processedResponse.widgets.length > 0) {
      await saveWidgets(processedResponse.widgets, projectId);
      setReturnOnlyMessage(false);
    } else {
      setReturnOnlyMessage(true);
    }

    // 8. Save AI response to conversation history
    await saveAIResponse(processedResponse.message, projectId);

    // 9. Save discovered data sources
    if (processedResponse.sources && processedResponse.sources.length > 0) {
      await saveDataSources(processedResponse.sources, projectId);
    }

    // 10. Refresh conversation and clear references
    await fetchMessages();
    clearWidgetReference();

  } catch (err) {
    setError(err instanceof Error ? err.message : "Error processing message");
    console.error("Error processing message:", err);
  } finally {
    setLoading(false);
    setDashboardLoading(false);
  }
};
```

### AI Mode Determination Logic

```typescript
// Intelligent mode selection based on conversation state
const determineAIMode = (
  isFirstMessage: boolean,
  referencedWidget: ReferencedWidget | null,
  messages: Message[],
  performanceMode: boolean = false
): DashboardMode => {
  // First message or empty dashboard -> f1 (full generation)
  if (isFirstMessage) {
    return performanceMode ? "l1" : "f1";
  }
  
  // Widget reference provided -> r2 (focused editing)
  if (referencedWidget) {
    return "r2";
  }
  
  // Performance-critical context -> l1 (lightweight)
  if (performanceMode) {
    return "l1";
  }
  
  // Analyze recent messages for intent
  const recentMessages = messages.slice(-3);
  const hasModificationIntent = recentMessages.some(msg =>
    msg.text.toLowerCase().includes("change") ||
    msg.text.toLowerCase().includes("modify") ||
    msg.text.toLowerCase().includes("update") ||
    msg.text.toLowerCase().includes("edit")
  );
  
  // Default for follow-up messages -> r1 (dashboard updates)
  return "r1";
};
```## AI
 Response Caching and Performance Optimization

### Response Caching Strategy

```typescript
interface CacheEntry {
  response: any;
  timestamp: number;
  mode: DashboardMode;
  contextHash: string;
}

// Cache AI responses for performance optimization
const cacheAIResponse = (
  query: string,
  mode: DashboardMode,
  context: any,
  response: any
): void => {
  const contextHash = generateContextHash(context);
  const cacheKey = `${mode}-${hashQuery(query)}-${contextHash}`;
  
  const entry: CacheEntry = {
    response,
    timestamp: Date.now(),
    mode,
    contextHash
  };
  
  // Mode-specific TTL values
  const ttl = {
    f1: 300000,  // 5 minutes (complex generation)
    l1: 600000,  // 10 minutes (simple, stable)
    r1: 180000,  // 3 minutes (context-dependent)
    r2: 60000    // 1 minute (specific edits)
  };
  
  // Store in memory cache with expiration
  responseCache.set(cacheKey, entry, ttl[mode]);
};

// Retrieve cached response if available and valid
const getCachedAIResponse = (
  query: string,
  mode: DashboardMode,
  context: any
): any | null => {
  const contextHash = generateContextHash(context);
  const cacheKey = `${mode}-${hashQuery(query)}-${contextHash}`;
  
  const entry = responseCache.get(cacheKey);
  if (!entry) return null;
  
  // Check if cache entry is still valid
  const now = Date.now();
  const age = now - entry.timestamp;
  const maxAge = {
    f1: 300000,  // 5 minutes
    l1: 600000,  // 10 minutes
    r1: 180000,  // 3 minutes
    r2: 60000    // 1 minute
  };
  
  if (age > maxAge[mode]) {
    responseCache.delete(cacheKey);
    return null;
  }
  
  return entry.response;
};

// Generate hash for context to enable cache invalidation
const generateContextHash = (context: any): string => {
  const relevantContext = {
    dataSourcesCount: context.dataSources?.length || 0,
    widgetsCount: context.previousWidgets?.length || 0,
    referencedWidget: context.referencedWidget?.id || null,
    chatHistoryLength: context.chatHistory?.length || 0
  };
  
  return btoa(JSON.stringify(relevantContext)).slice(0, 16);
};

// Generate hash for query normalization
const hashQuery = (query: string): string => {
  // Normalize query for better cache hits
  const normalized = query.toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
  
  return btoa(normalized).slice(0, 16);
};
```

### Performance Monitoring

```typescript
interface ConversationMetrics {
  responseTime: number;
  cacheHitRate: number;
  errorRate: number;
  averageMessageLength: number;
  contextSize: number;
}

// Track conversation performance metrics
const trackConversationMetrics = (
  startTime: number,
  endTime: number,
  cacheHit: boolean,
  error: boolean,
  messageLength: number,
  contextSize: number
): void => {
  const metrics: ConversationMetrics = {
    responseTime: endTime - startTime,
    cacheHitRate: cacheHit ? 1 : 0,
    errorRate: error ? 1 : 0,
    averageMessageLength: messageLength,
    contextSize
  };
  
  // Store metrics for analysis
  conversationMetricsHistory.push({
    ...metrics,
    timestamp: Date.now()
  });
  
  // Alert on performance issues
  if (metrics.responseTime > 10000) { // 10 seconds
    console.warn('Slow conversation response:', metrics.responseTime);
  }
  
  if (metrics.contextSize > 50000) { // 50KB
    console.warn('Large context size:', metrics.contextSize);
  }
};

// Calculate rolling performance averages
const getPerformanceStats = (windowSize: number = 100): ConversationMetrics => {
  const recent = conversationMetricsHistory.slice(-windowSize);
  
  return {
    responseTime: recent.reduce((sum, m) => sum + m.responseTime, 0) / recent.length,
    cacheHitRate: recent.reduce((sum, m) => sum + m.cacheHitRate, 0) / recent.length,
    errorRate: recent.reduce((sum, m) => sum + m.errorRate, 0) / recent.length,
    averageMessageLength: recent.reduce((sum, m) => sum + m.averageMessageLength, 0) / recent.length,
    contextSize: recent.reduce((sum, m) => sum + m.contextSize, 0) / recent.length
  };
};
```

### Context Size Optimization

```typescript
// Optimize context size for better performance
const optimizeContextSize = (
  context: any,
  mode: DashboardMode,
  maxSize: number = 50000
): any => {
  const optimized = { ...context };
  
  // Mode-specific optimization strategies
  const strategies = {
    f1: optimizeF1Context,
    l1: optimizeL1Context,
    r1: optimizeR1Context,
    r2: optimizeR2Context
  };
  
  const optimizer = strategies[mode];
  const result = optimizer(optimized, maxSize);
  
  // Verify size reduction
  const originalSize = JSON.stringify(context).length;
  const optimizedSize = JSON.stringify(result).length;
  
  if (optimizedSize > maxSize) {
    console.warn(`Context still too large after optimization: ${optimizedSize}/${maxSize}`);
  }
  
  console.log(`Context optimization: ${originalSize} -> ${optimizedSize} bytes`);
  
  return result;
};

// Mode-specific context optimizers
const optimizeF1Context = (context: any, maxSize: number): any => {
  // For f1 mode, preserve comprehensive context but limit data sources
  if (context.dataSources && context.dataSources.length > 10) {
    context.dataSources = context.dataSources.slice(0, 10);
  }
  
  // Limit chat history
  if (context.chatHistory && context.chatHistory.length > 15) {
    context.chatHistory = context.chatHistory.slice(-15);
  }
  
  return context;
};

const optimizeL1Context = (context: any, maxSize: number): any => {
  // For l1 mode, minimize everything for speed
  context.chatHistory = context.chatHistory?.slice(-5) || [];
  context.dataSources = context.dataSources?.slice(0, 3) || [];
  delete context.previousWidgets; // Not needed for l1
  
  return context;
};

const optimizeR1Context = (context: any, maxSize: number): any => {
  // For r1 mode, balance context and performance
  context.chatHistory = context.chatHistory?.slice(-10) || [];
  context.dataSources = context.dataSources?.slice(0, 8) || [];
  
  // Summarize previous widgets if too many
  if (context.previousWidgets && context.previousWidgets.length > 20) {
    context.previousWidgets = summarizeWidgets(context.previousWidgets);
  }
  
  return context;
};

const optimizeR2Context = (context: any, maxSize: number): any => {
  // For r2 mode, focus on the target widget
  context.chatHistory = context.chatHistory?.slice(-3) || [];
  
  // Only include focused widget and immediate context
  if (context.focusedWidget) {
    delete context.previousWidgets; // Not needed when focusing
  }
  
  return context;
};
```## St
ate Persistence and Recovery

### Conversation State Persistence

```typescript
// Persist conversation state across sessions
const persistConversationState = (projectId: string, state: ConversationState) => {
  const stateKey = `conversation_state_${projectId}`;
  const persistableState = {
    referencedWidget: state.referencedWidget,
    lastMessageTimestamp: Date.now(),
    messageCount: state.messages.length
  };
  
  localStorage.setItem(stateKey, JSON.stringify(persistableState));
};

// Restore conversation state on component mount
const restoreConversationState = (projectId: string): Partial<ConversationState> => {
  const stateKey = `conversation_state_${projectId}`;
  const stored = localStorage.getItem(stateKey);
  
  if (!stored) return {};
  
  try {
    const parsed = JSON.parse(stored);
    
    // Check if state is recent (within 24 hours)
    const isRecent = Date.now() - parsed.lastMessageTimestamp < 24 * 60 * 60 * 1000;
    
    if (isRecent) {
      return {
        referencedWidget: parsed.referencedWidget
      };
    }
  } catch (error) {
    console.error('Failed to restore conversation state:', error);
  }
  
  return {};
};
```

### Error Recovery and Resilience

```typescript
// Conversation error recovery
const handleConversationError = (
  error: any,
  context: {
    message: string;
    projectId: string;
    attempt: number;
  }
): Promise<void> => {
  console.error('Conversation error:', error);
  
  // Retry logic for transient errors
  if (context.attempt < 3 && isRetryableError(error)) {
    return new Promise((resolve) => {
      setTimeout(() => {
        handleSendMessage(context.message);
        resolve();
      }, Math.pow(2, context.attempt) * 1000); // Exponential backoff
    });
  }
  
  // Fallback to error message
  setError(getErrorMessage(error));
  setLoading(false);
  setDashboardLoading(false);
  
  return Promise.resolve();
};

const isRetryableError = (error: any): boolean => {
  return error.status === 429 || // Rate limit
         error.status === 503 || // Service unavailable
         error.status === 502;   // Bad gateway
};

const getErrorMessage = (error: any): string => {
  if (error.status === 429) {
    return "Rate limit exceeded. Please wait a moment before trying again.";
  }
  if (error.status === 401) {
    return "Authentication error. Please refresh the page and try again.";
  }
  return "An error occurred while processing your message. Please try again.";
};
```

## Best Practices and Guidelines

### Context Management Best Practices

1. **Optimize Context Size**:
   - Use mode-specific context limits
   - Prioritize recent and relevant messages
   - Truncate large data sources appropriately
   - Remove redundant information

2. **State Persistence**:
   - Persist critical state across sessions
   - Implement graceful state recovery
   - Handle state corruption gracefully
   - Clear stale state automatically

3. **Performance Optimization**:
   - Implement intelligent caching strategies
   - Monitor response times and context sizes
   - Use appropriate cache TTL values
   - Optimize context based on usage patterns

4. **Error Handling**:
   - Implement retry logic for transient errors
   - Provide meaningful error messages
   - Maintain conversation continuity during errors
   - Log errors for debugging and improvement

### Conversation Flow Guidelines

1. **Natural Interaction**:
   - Maintain conversation context across messages
   - Support widget referencing for focused editing
   - Preserve user intent throughout the conversation
   - Provide clear feedback on system state

2. **Performance Considerations**:
   - Cache responses when appropriate
   - Optimize context size for each AI mode
   - Monitor and alert on performance issues
   - Implement graceful degradation strategies

3. **User Experience**:
   - Provide immediate feedback on user actions
   - Show loading states during processing
   - Clear widget references after use
   - Handle edge cases gracefully

## Reference Files

- **Message Hook**: #[[file:client/src/app/dashboard/hooks/useMessages.ts]]
- **Chat Box Component**: #[[file:client/src/app/dashboard/components/chat/ChatBox.tsx]]
- **Chat Side Panel**: #[[file:client/src/app/dashboard/components/chat/ChatSidePanel.tsx]]
- **Messages API**: #[[file:client/src/app/api/messages.ts]]
- **Perplexity Service**: #[[file:server/supabase/functions/_shared/perplexityService.ts]]
- **AI Integration**: #[[file:.kiro/steering/ai-integration.md]]
- **Perplexity API Modes**: #[[file:.kiro/steering/perplexity-api-modes-documentation.md]]
- **Prompt Engineering**: #[[file:.kiro/steering/prompt-engineering-optimization.md]]
- **Dashboard Creation Workflow**: #[[file:.kiro/steering/ai-dashboard-creation-workflow.md]]