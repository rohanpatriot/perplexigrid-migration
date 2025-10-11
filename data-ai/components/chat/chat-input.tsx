"use client";

import { KeyboardEvent } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (message: string) => void;
  isLoading?: boolean;
  referencedWidget?: {
    id: string;
    name?: string;
  };
}

export function ChatInput({
  value,
  onChange,
  onSubmit,
  isLoading = false,
  referencedWidget,
}: ChatInputProps) {
  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (value.trim() && !isLoading) {
        onSubmit(value);
        onChange("");
      }
    }
  };

  const handleSubmit = () => {
    if (value.trim() && !isLoading) {
      onSubmit(value);
      onChange("");
    }
  };

  return (
    <div className="space-y-2">
      {/* Referenced widget indicator */}
      {referencedWidget && (
        <div className="flex items-center">
          <Badge variant="outline" className="text-xs">
            Referencing:{" "}
            {referencedWidget.name || `Widget ${referencedWidget.id}`}
          </Badge>
        </div>
      )}

      {/* Input area */}
      <div className="flex items-end space-x-2">
        <Textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a message..."
          disabled={isLoading}
          className="min-h-[40px] max-h-32 resize-none"
          rows={1}
        />
        <Button
          onClick={handleSubmit}
          disabled={!value.trim() || isLoading}
          size="icon"
          className="shrink-0"
        >
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
