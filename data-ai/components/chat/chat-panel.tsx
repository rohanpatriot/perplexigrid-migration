"use client";

import { useState, useEffect, useRef } from "react";
import { X, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { ChatInput } from "./chat-input";
import { useMessages } from "@/hooks/use-messages";
import { useSession } from "next-auth/react";
import { cn } from "@/lib/utils";

interface ChatPanelProps {
  isOpen: boolean;
  onClose: () => void;
  projectId?: string;
  onDashboardLoading?: (loading: boolean) => void;
  onWidgetsUpdated?: () => void;
  onDataSourcesUpdated?: () => void;
  referencedWidgetRequest?: {
    id: string;
    name?: string;
  } | null;
  onReferenceConsumed?: () => void;
}

export function ChatPanel({
  isOpen,
  onClose,
  projectId,
  onDashboardLoading,
  onWidgetsUpdated,
  onDataSourcesUpdated,
  referencedWidgetRequest,
  onReferenceConsumed,
}: ChatPanelProps) {
  const { data: session } = useSession();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const {
    messages,
    input,
    setInput,
    handleSubmit,
    isLoading,
    isDashboardLoading,
    referencedWidget,
    setReferencedWidget,
  } = useMessages(projectId, {
    onWidgetsUpdated,
    onDataSourcesUpdated,
  });

  // Reflect externally requested widget references into chat context
  useEffect(() => {
    if (referencedWidgetRequest) {
      setReferencedWidget(referencedWidgetRequest);
    }
  }, [referencedWidgetRequest, setReferencedWidget]);

  // Notify parent once reference has been consumed/cleared
  useEffect(() => {
    if (!referencedWidget && referencedWidgetRequest && onReferenceConsumed) {
      onReferenceConsumed();
    }
  }, [referencedWidget, referencedWidgetRequest, onReferenceConsumed]);

  // Notify parent about dashboard loading state
  useEffect(() => {
    onDashboardLoading?.(isDashboardLoading);
  }, [isDashboardLoading, onDashboardLoading]);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isDashboardLoading]);

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const ChatContent = () => (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b">
        <div className="flex items-center space-x-2">
          <MessageSquare className="h-5 w-5" />
          <h2 className="font-semibold">PerplexiGrid</h2>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message, index) => (
          <div key={index} className="flex items-start space-x-3">
            <Avatar className="h-7 w-7 border">
              {message.role === "user" ? (
                <>
                  <AvatarImage src={session?.user?.image || ""} />
                  <AvatarFallback className="text-xs">
                    {session?.user?.name ? getInitials(session.user.name) : "U"}
                  </AvatarFallback>
                </>
              ) : (
                <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                  AI
                </AvatarFallback>
              )}
            </Avatar>
            <div className="flex-1 space-y-1">
              <div className="text-sm font-medium">
                {message.role === "user" ? "You" : "PerplexiGrid"}
              </div>
              <div className="text-sm text-muted-foreground break-words">
                {message.content}
              </div>
            </div>
          </div>
        ))}

        {/* Loading skeleton */}
        {isDashboardLoading && (
          <div className="flex items-start space-x-3">
            <Avatar className="h-7 w-7 border">
              <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                AI
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 space-y-2">
              <div className="text-sm font-medium">PerplexiGrid</div>
              <div className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t">
        <ChatInput
          value={input}
          onChange={setInput}
          onSubmit={handleSubmit}
          isLoading={isLoading}
          referencedWidget={referencedWidget}
        />
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile sheet */}
      <Sheet open={isOpen} onOpenChange={onClose}>
        <SheetContent
          side="bottom"
          className="h-[90vh] p-0 rounded-t-lg lg:hidden"
        >
          <div className="w-10 h-1 bg-muted rounded-full mx-auto mt-2 mb-4" />
          <ChatContent />
        </SheetContent>
      </Sheet>

      {/* Desktop panel */}
      <div
        className={cn(
          "hidden lg:flex lg:flex-col lg:w-80 lg:border-l lg:bg-background",
          isOpen ? "lg:block" : "lg:hidden"
        )}
      >
        <ChatContent />
      </div>
    </>
  );
}
