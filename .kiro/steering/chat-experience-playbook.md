---
title: Chat Experience Playbook
inclusion: fileMatch
fileMatchPattern: "components/chat/**/*"
description: Patterns for the AI chat shell, prompt handling, and transcript persistence in PerplexiGrid.
tags:
  - chat
  - ai
  - ui
---

# Experience Goals

- **Seamless dialogue** – chat responses stream token-by-token with clear loading states.
- **Context aware** – user prompts, widget references, and data sources are reflected in API payloads.
- **Responsive design** – mobile and desktop layouts share logic but optimize for available space.
- **Observable** – errors, rate limits, and retries are surfaced to users with actionable messaging.

## Component Map

| Component | Location | Responsibility |
|-----------|----------|----------------|
| `ChatPanel` | `components/chat/chat-panel.tsx` | Shell layout, responsive behavior, message rendering. |
| `ChatInput` | `components/chat/chat-input.tsx` | Prompt capture, keyboard shortcuts, reference chips. |
| `ChatMessage` | `components/ai-elements/message.tsx` | Styled message bubbles with role-specific visuals. |
| `AIErrorFallback` | `components/ai-elements/error-recovery.tsx` | Graceful failures when streaming or validation breaks. |

## Behavioral Rules

- Use `useChat` from the Vercel AI SDK with a `DefaultChatTransport` pointing at `/api/ai/sonar/${mode}`; include the `X-AI-Mode` header for observability.
- Determine mode based on project context:
  - First prompt for a project → `f1` (regardless of project history).
  - Subsequent prompts without a targeted widget → `r1`.
  - Prompts tied to a `referencedWidget` → `r2` (focused edit).
  - Lightweight/mobile contexts should call the l1 route explicitly when implemented.
- On submission:
  - Optimistically append the user message to local state.
  - Trigger loading indicators (`isDashboardLoading`) to refresh widgets after streaming completes.
  - Persist message history to `/api/projects/[id]/messages`.
- Handle errors by clearing `isDashboardLoading`, logging via `console.error`, and rendering `AIErrorFallback`.

## UX Details

- **Scrolling** – keep transcript pinned to the bottom using `messagesEndRef.scrollIntoView`.
- **Keyboard Shortcuts** – `⌘ + Enter` (Mac) or `Ctrl + Enter` submits; `Escape` clears focus.
- **Attachments / References** – tracked via `referencedWidget` state; highlight referenced widgets in the transcript once supported.
- **Loading States** – show skeleton bubbles with shimmer animations while streaming.
- **Avatars** – use user image when available; fallback to initials or "AI" badge.

## Persistence & APIs

- `MessageRepository` is the source of truth—always persist chat content after streaming finishes.
- Fetch existing history on mount via `/api/projects/[projectId]/messages` and hydrate `messages` state.
- Maintain a 10-message window for AI context (`MessageRepository.findByProjectId(projectId, 10)`).
- Ensure rate limit responses (429) render clear retry instructions.

## Testing

- Unit test chat components using React Testing Library to confirm submission flows and loading transitions.
- Integration tests (Playwright) should cover:
  - Mobile sheet vs. desktop sidebar.
  - Streaming success and failure paths.
  - Rate limit responses.
- Mock `useChat` when testing UI to avoid hitting live endpoints.

## References

- `.kiro/steering/ui-component-guidelines.md` – shared UI patterns and theming.
- `.kiro/steering/ai-integration-playbook.md` – streaming hooks, mode behaviors, and validation.
- `.kiro/steering/api-standards.md` – response envelopes and error handling requirements.
- `perplexigrid/client/src/app/dashboard/components/chat/**` – legacy behavior for parity validation.
