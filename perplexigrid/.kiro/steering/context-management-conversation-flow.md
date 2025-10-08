---
inclays
---

# Context Management and Conversation Flow Documentation

## Overview

PerplexiGrid's AI system maintainsegies.

##e

### Core State Management

```typescript
interface ConversationState {
  
widget
    id: string;
  ull;
  loading: boolean;           ate
  dashboardLoaditate
  error: string | null;           // Error state
  returnOnlyMessage: boolean
}

interf {
  sender: "user" | "system";       // Message origin
  text: string;y)
}

// Database message structure
interface DatabaseMessage {
  id: string;
  messag
  project_id: string;
  from_user: booI
  cstring;
}
```

### Sategy

```typescript
// Message persistence with converuity
cons
{
    message,
   ojectId,
,
  };

  
  await M;
  
  // Update local state ly
  co {
    se",
    text: message,
  };
  setMessages((]);
};

const saveAIResponse = async (message: string, => {
  //ned)
  await MessageAPI.create({
  e,
  rojectId,
    from_user: false,
  });
};
```