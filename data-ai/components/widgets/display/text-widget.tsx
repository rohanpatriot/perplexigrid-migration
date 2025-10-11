'use client';

import React from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { TextData } from '@/lib/widgets/types';

interface TextWidgetProps {
  data: TextData;
  id: string;
}

export default function TextWidget({ data, id }: TextWidgetProps) {
  // Simple markdown-like formatting
  const formatContent = (content: string) => {
    return content
      .split('\n')
      .map((line, index) => {
        // Handle headers
        if (line.startsWith('# ')) {
          return (
            <h1 key={index} className="text-lg font-bold mb-2 mt-4 first:mt-0">
              {line.substring(2)}
            </h1>
          );
        }
        if (line.startsWith('## ')) {
          return (
            <h2 key={index} className="text-base font-semibold mb-2 mt-3 first:mt-0">
              {line.substring(3)}
            </h2>
          );
        }
        if (line.startsWith('### ')) {
          return (
            <h3 key={index} className="text-sm font-medium mb-1 mt-2 first:mt-0">
              {line.substring(4)}
            </h3>
          );
        }

        // Handle bullet points
        if (line.startsWith('- ') || line.startsWith('* ')) {
          return (
            <li key={index} className="text-sm ml-4 mb-1">
              {line.substring(2)}
            </li>
          );
        }

        // Handle numbered lists
        const numberedMatch = line.match(/^(\d+)\.\s(.+)/);
        if (numberedMatch) {
          return (
            <li key={index} className="text-sm ml-4 mb-1 list-decimal">
              {numberedMatch[2]}
            </li>
          );
        }

        // Handle empty lines
        if (line.trim() === '') {
          return <br key={index} />;
        }

        // Regular paragraph
        return (
          <p key={index} className="text-sm mb-2 leading-relaxed">
            {line}
          </p>
        );
      });
  };

  return (
    <div className="h-full w-full">
      <ScrollArea className="h-full w-full">
        <div className="p-4 prose prose-sm max-w-none dark:prose-invert">
          {formatContent(data.content)}
        </div>
      </ScrollArea>
    </div>
  );
}