'use client';

import React from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TimelineData } from '@/lib/widgets/types';

interface TimelineWidgetProps {
  data: TimelineData;
  id: string;
}

export default function TimelineWidget({ data, id }: TimelineWidgetProps) {
  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return {
        date: date.toLocaleDateString('en-US', { 
          month: 'short', 
          day: 'numeric' 
        }),
        time: date.toLocaleTimeString('en-US', { 
          hour: '2-digit', 
          minute: '2-digit' 
        }),
        full: date.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        }),
      };
    } catch {
      return {
        date: dateString,
        time: '',
        full: dateString,
      };
    }
  };

  return (
    <div className="h-full w-full">
      <ScrollArea className="h-full w-full">
        <div className="p-4">
          <div className="relative">
            {/* Timeline line */}
            <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-border" />
            
            {/* Timeline events */}
            <div className="space-y-6">
              {data.events.map((event, index) => {
                const formattedDate = formatDate(event.date);
                const isLast = index === data.events.length - 1;
                
                return (
                  <div key={index} className="relative flex items-start space-x-4">
                    {/* Timeline dot */}
                    <div className={cn(
                      "relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 bg-background",
                      index === 0 ? "border-primary" : "border-muted-foreground"
                    )}>
                      {index === 0 ? (
                        <div className="h-2 w-2 rounded-full bg-primary" />
                      ) : (
                        <div className="h-1.5 w-1.5 rounded-full bg-muted-foreground" />
                      )}
                    </div>
                    
                    {/* Event content */}
                    <div className="flex-1 min-w-0 pb-6">
                      <div className="flex items-center space-x-2 mb-1">
                        <Badge 
                          variant={index === 0 ? "default" : "secondary"}
                          className="text-xs"
                        >
                          <Calendar className="h-3 w-3 mr-1" />
                          {formattedDate.date}
                        </Badge>
                        {formattedDate.time && (
                          <Badge variant="outline" className="text-xs">
                            <Clock className="h-3 w-3 mr-1" />
                            {formattedDate.time}
                          </Badge>
                        )}
                      </div>
                      
                      <div className="text-sm font-medium text-foreground mb-1">
                        {event.label}
                      </div>
                      
                      <div className="text-xs text-muted-foreground">
                        {formattedDate.full}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}