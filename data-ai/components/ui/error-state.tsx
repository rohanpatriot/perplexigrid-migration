"use client";

import React from 'react';
import { AlertTriangle, RefreshCw, Home, ArrowLeft } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ErrorStateProps {
  title?: string;
  message?: string;
  description?: string;
  onRetry?: () => void;
  onGoHome?: () => void;
  onGoBack?: () => void;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'card' | 'inline' | 'fullscreen';
  showIcon?: boolean;
}

export function ErrorState({
  title = "Something went wrong",
  message = "An unexpected error occurred",
  description,
  onRetry,
  onGoHome,
  onGoBack,
  className,
  size = 'md',
  variant = 'card',
  showIcon = true,
}: ErrorStateProps) {
  const iconSize = {
    sm: 'h-5 w-5',
    md: 'h-8 w-8',
    lg: 'h-12 w-12',
  }[size];

  const textSize = {
    sm: { title: 'text-sm', message: 'text-xs', description: 'text-xs' },
    md: { title: 'text-lg', message: 'text-sm', description: 'text-sm' },
    lg: { title: 'text-2xl', message: 'text-base', description: 'text-sm' },
  }[size];

  const spacing = {
    sm: 'space-y-2',
    md: 'space-y-4',
    lg: 'space-y-6',
  }[size];

  const padding = {
    sm: 'p-4',
    md: 'p-6',
    lg: 'p-8',
  }[size];

  const content = (
    <div className={cn(
      'flex flex-col items-center justify-center text-center',
      spacing
    )}>
      {showIcon && (
        <AlertTriangle className={cn(iconSize, 'text-destructive')} />
      )}
      
      <div className="space-y-2">
        <h3 className={cn('font-semibold text-foreground', textSize.title)}>
          {title}
        </h3>
        <p className={cn('text-muted-foreground', textSize.message)}>
          {message}
        </p>
        {description && (
          <p className={cn('text-muted-foreground', textSize.description)}>
            {description}
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-2 justify-center">
        {onRetry && (
          <Button
            onClick={onRetry}
            variant="default"
            size={size === 'lg' ? 'default' : 'sm'}
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Try Again
          </Button>
        )}
        
        {onGoBack && (
          <Button
            onClick={onGoBack}
            variant="outline"
            size={size === 'lg' ? 'default' : 'sm'}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Go Back
          </Button>
        )}
        
        {onGoHome && (
          <Button
            onClick={onGoHome}
            variant="outline"
            size={size === 'lg' ? 'default' : 'sm'}
          >
            <Home className="h-4 w-4 mr-2" />
            Go Home
          </Button>
        )}
      </div>
    </div>
  );

  if (variant === 'inline') {
    return (
      <div className={cn('error-state-inline', className)}>
        {content}
      </div>
    );
  }

  if (variant === 'fullscreen') {
    return (
      <div className={cn(
        'error-state-fullscreen min-h-screen flex items-center justify-center',
        className
      )}>
        <div className="max-w-md w-full mx-4">
          {content}
        </div>
      </div>
    );
  }

  return (
    <Card className={cn('error-state-card', className)}>
      <CardContent className={padding}>
        {content}
      </CardContent>
    </Card>
  );
}

// Specialized error components for common use cases
export function WidgetErrorState({ 
  title = "Widget Error",
  message = "This widget couldn't be loaded",
  onRetry,
  className 
}: { 
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string; 
}) {
  return (
    <ErrorState
      title={title}
      message={message}
      onRetry={onRetry}
      size="sm"
      className={cn('h-full', className)}
    />
  );
}

export function DashboardErrorState({ 
  title = "Dashboard Error",
  message = "Unable to load your dashboard",
  description = "Please check your connection and try again",
  onRetry,
  onGoHome,
  className 
}: { 
  title?: string;
  message?: string;
  description?: string;
  onRetry?: () => void;
  onGoHome?: () => void;
  className?: string; 
}) {
  return (
    <ErrorState
      title={title}
      message={message}
      description={description}
      onRetry={onRetry}
      onGoHome={onGoHome}
      size="lg"
      className={cn('min-h-[400px]', className)}
    />
  );
}

export function NetworkErrorState({ 
  onRetry,
  className 
}: { 
  onRetry?: () => void;
  className?: string; 
}) {
  return (
    <ErrorState
      title="Connection Error"
      message="Unable to connect to the server"
      description="Please check your internet connection and try again"
      onRetry={onRetry}
      className={className}
    />
  );
}

export function NotFoundErrorState({ 
  title = "Not Found",
  message = "The page you're looking for doesn't exist",
  onGoHome,
  onGoBack,
  className 
}: { 
  title?: string;
  message?: string;
  onGoHome?: () => void;
  onGoBack?: () => void;
  className?: string; 
}) {
  return (
    <ErrorState
      title={title}
      message={message}
      onGoHome={onGoHome}
      onGoBack={onGoBack}
      variant="fullscreen"
      className={className}
    />
  );
}

export type { ErrorStateProps };