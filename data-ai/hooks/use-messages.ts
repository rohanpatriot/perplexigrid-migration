"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useChat } from "ai/react";
import { DefaultChatTransport } from "ai";
import { DashboardMode } from "@/lib/ai/types";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt?: Date;
}

interface ReferencedWidget {
  id: string;
  name?: string;
}

interface UseMessagesOptions {
  onWidgetsUpdated?: () => void;
  onDataSourcesUpdated?: () => void;
}

export function useMessages(projectId?: string, options?: UseMessagesOptions) {
  const [isDashboardLoading, setIsDashboardLoading] = useState(false);
  const [referencedWidget, setReferencedWidget] =
    useState<ReferencedWidget | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [mode, setMode] = useState<DashboardMode>("f1");
  const hasHistoryRef = useRef(false);

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: `/api/ai/sonar/${mode}`,
      }),
    [mode]
  );

  // Use Vercel AI SDK's useChat hook
  const {
    messages: chatMessages,
    input,
    setInput,
    sendMessage,
    isLoading,
    error,
  } = useChat({
    transport,
    onResponse: () => {
      setIsDashboardLoading(true);
    },
    onFinish: ({ message, isAbort, isDisconnect, isError }) => {
      setIsDashboardLoading(false);
      setReferencedWidget(null); // Clear reference after response
      setMode("r1"); // Default to refinement mode after first response
      hasHistoryRef.current = true;

      // Only refresh if the message completed successfully (not aborted or errored)
      if (!isAbort && !isDisconnect && !isError) {
        // Refresh widgets and data sources after successful AI response
        // This ensures the dashboard updates with newly created widgets/sources
        setTimeout(() => {
          options?.onWidgetsUpdated?.();
          options?.onDataSourcesUpdated?.();
        }, 500); // Small delay to ensure server-side processing is complete
      }
    },
    onError: (error) => {
      console.error("Chat error:", error);
      setIsDashboardLoading(false);
    },
  });

  // Fetch existing messages when component mounts or projectId changes
  const fetchMessages = useCallback(async () => {
    if (!projectId) return;

    try {
      const response = await fetch(`/api/projects/${projectId}/messages`);
      if (response.ok) {
        const data = await response.json();
        const formattedMessages: Message[] = data.map((msg: any) => ({
          id: msg.id,
          role: msg.fromUser ? "user" : "assistant",
          content: msg.message,
          createdAt: new Date(msg.createdAt),
        }));
        setMessages(formattedMessages);
      }
    } catch (error) {
      console.error("Failed to fetch messages:", error);
    }
  }, [projectId]);

  useEffect(() => {
    hasHistoryRef.current = false;
    setMode("f1");
  }, [projectId]);

  // Custom submit handler that includes project context
  const handleSubmit = useCallback(
    (message: string) => {
      const trimmed = message.trim();
      if (!trimmed || !projectId) return;

      // Add user message immediately for better UX
      const userMessage: Message = {
        id: `user-${Date.now()}`,
        role: "user",
        content: trimmed,
        createdAt: new Date(),
      };

      setMessages((prev) => [...prev, userMessage]);

      // Determine appropriate AI mode
      const nextMode: DashboardMode = referencedWidget
        ? "r2"
        : hasHistoryRef.current
        ? "r1"
        : "f1";

      if (nextMode !== mode) {
        setMode(nextMode);
      }

      // Send message with dynamic request options
      sendMessage(trimmed, {
        body: {
          projectId,
          query: trimmed,
          referencedWidgetId: referencedWidget?.id ?? null,
        },
        headers: {
          "X-AI-Mode": nextMode,
        },
      }).catch((error) => {
        console.error("Failed to send AI message:", error);
        setIsDashboardLoading(false);
      });

      hasHistoryRef.current = true;
      setInput("");
    },
    [
      projectId,
      referencedWidget,
      sendMessage,
      setInput,
      mode,
    ]
  );

  // Sync chat messages with local messages state
  useEffect(() => {
    if (chatMessages.length > 0) {
      const formattedMessages: Message[] = chatMessages.map((msg) => ({
        id: msg.id,
        role: msg.role as "user" | "assistant",
        content: msg.content,
        createdAt: msg.createdAt,
      }));
      setMessages(formattedMessages);
    }
  }, [chatMessages]);

  // Fetch messages on mount
  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  useEffect(() => {
    if (messages.length > 0) {
      hasHistoryRef.current = true;
      setMode("r1");
    }
  }, [messages.length]);

  return {
    messages,
    input,
    setInput,
    handleSubmit,
    isLoading,
    isDashboardLoading,
    error,
    referencedWidget,
    setReferencedWidget,
    refreshMessages: fetchMessages,
  };
}
