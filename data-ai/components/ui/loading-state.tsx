"use client";

import React from 'react';
import { Loader2, AlertCircle, CheckCircle2, Clock } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type LoadingStateType = 'loading' | 'success' | 'error' | 'idle';

interface LoadingStateProps {
  state: LoadingStateType;
  message?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
  inline?: boolean;
}

export function LoadingState({
  state,
  message,
  description,
  onRetry,
  className,
  size = 'md',
  showIcon = true,
  inline = false,
}: LoadingStateProps) {
  const getIcon = () => {
    if (!showIcon) return null;

    const iconSize = {
      sm: 'h-4 w-4',
      md: 'h-6 w-6',
      lg: 'h-8 w-8',
    }[size];

    switch (state) {
      case 'loading':
        return <Loader2 className={cn(iconSize, 'animate-spin text-primary')} />;
      case 'success':
        return <CheckCircle2 className={cn(iconSize, 'text-green-500')} />;
      case 'error':
        return <AlertCircle className={cn(iconSize, 'text-destructive')} />;
      case 'idle':
        return <Clock className={cn(iconSize, 'text-muted-foreground')} />;
      default:
        return null;
    }
  };

  const getDefaultMessage = () => {
    switch (state) {
      case 'loading':
        return 'Loading...';
      case 'success':
        return 'Success!';
      case 'error':
        return 'Something went wrong';
      case 'idle':
        return 'Ready';
      default:
        return '';
    }
  };

  const textSize = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg',
  }[size];

  const spacing = {
    sm: 'space-y-2',
    md: 'space-y-3',
    lg: 'space-y-4',
  }[size];

  const content = (
    <div className={cn(
      'flex flex-col items-center justify-center text-center',
      spacing,
      inline ? 'flex-row space-y-0 space-x-2' : ''
    )}>
      {getIcon()}
      <div className={cn(inline ? 'text-left' : '')}>
        <p className={cn('font-medium', textSize)}>
          {message || getDefaultMessage()}
        </p>
        {description && (
          <p className={cn(
            'text-muted-foreground',
            size === 'sm' ? 'text-xs' : 'text-sm',
            inline ? 'mt-0' : 'mt-1'
          )}>
            {description}
          </p>
        )}
      </div>
      {state === 'error' && onRetry && (
        <Button
          onClick={onRetry}
          variant="outline"
          size={size === 'lg' ? 'default' : 'sm'}
          className={cn(inline ? 'ml-auto' : '')}
        >
          Try Again
        </Button>
      )}
    </div>
  );

  if (inline) {
    return (
      <div className={cn('flex items-center', className)}>
        {content}
      </div>
    );
  }

  return (
    <Card className={cn('loading-state', className)}>
      <CardContent className={cn(
        'flex items-center justify-center',
        size === 'sm' ? 'p-4' : size === 'lg' ? 'p-8' : 'p-6'
      )}>
        {content}
      </CardContent>
    </Card>
  );
}

// Specialized loading components for common use cases
export function WidgetLoadingState({ 
  message = "Loading widget...",
  className 
}: { 
  message?: string; 
  className?: string; 
}) {
  return (
    <LoadingState
      state="loading"
      message={message}
      size="md"
      className={cn('h-full', className)}
    />
  );
}

export function DashboardLoadingState({ 
  message = "Loading dashboard...",
  description = "Please wait while we fetch your widgets",
  className 
}: { 
  message?: string; 
  description?: string;
  className?: string; 
}) {
  return (
    <LoadingState
      state="loading"
      message={message}
      description={description}
      size="lg"
      className={cn('min-h-[400px]', className)}
    />
  );
}

export function InlineLoadingState({ 
  message = "Loading...",
  className 
}: { 
  message?: string; 
  className?: string; 
}) {
  return (
    <LoadingState
      state="loading"
      message={message}
      size="sm"
      inline
      className={className}
    />
  );
}

export type { LoadingStateProps, LoadingStateType };