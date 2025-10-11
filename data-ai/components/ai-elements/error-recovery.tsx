'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle, RefreshCw, MessageSquare, Lightbulb } from 'lucide-react';

interface AIErrorFallbackProps {
  error?: Error | string;
  onRetry?: () => void;
  onFeedback?: () => void;
  suggestions?: string[];
}

/**
 * Fallback component for AI service failures
 */
export function AIErrorFallback({ 
  error, 
  onRetry, 
  onFeedback,
  suggestions = []
}: AIErrorFallbackProps) {
  const errorMessage = typeof error === 'string' ? error : error?.message || 'AI service is temporarily unavailable';

  return (
    <Card className="w-full max-w-md mx-auto border-destructive/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-destructive">
          <AlertTriangle className="h-5 w-5" />
          AI Service Error
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert>
          <AlertDescription>
            {errorMessage}
          </AlertDescription>
        </Alert>

        {suggestions.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Lightbulb className="h-4 w-4" />
              Suggestions:
            </div>
            <ul className="text-sm text-muted-foreground space-y-1">
              {suggestions.map((suggestion, index) => (
                <li key={index} className="flex items-start gap-2">
                  <span className="text-xs mt-1">•</span>
                  <span>{suggestion}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex gap-2">
          {onRetry && (
            <Button onClick={onRetry} variant="outline" className="flex-1">
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry
            </Button>
          )}
          {onFeedback && (
            <Button onClick={onFeedback} variant="ghost" className="flex-1">
              <MessageSquare className="h-4 w-4 mr-2" />
              Report Issue
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

interface InvalidResponseFallbackProps {
  response?: any;
  onRetry?: () => void;
  onEditManually?: () => void;
}

/**
 * Fallback component for invalid AI responses
 */
export function InvalidResponseFallback({
  response,
  onRetry,
  onEditManually
}: InvalidResponseFallbackProps) {
  return (
    <Card className="w-full max-w-md mx-auto border-warning/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-warning">
          <AlertTriangle className="h-5 w-5" />
          Invalid Response
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert>
          <AlertDescription>
            The AI generated an invalid response that couldn't be processed. 
            This might be due to malformed data or unsupported widget types.
          </AlertDescription>
        </Alert>

        {response && (
          <details className="text-xs">
            <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
              View raw response
            </summary>
            <pre className="mt-2 p-2 bg-muted rounded text-xs overflow-auto max-h-32">
              {JSON.stringify(response, null, 2)}
            </pre>
          </details>
        )}

        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Lightbulb className="h-4 w-4" />
            Try these solutions:
          </div>
          <ul className="text-sm text-muted-foreground space-y-1">
            <li className="flex items-start gap-2">
              <span className="text-xs mt-1">•</span>
              <span>Rephrase your request more clearly</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-xs mt-1">•</span>
              <span>Ask for simpler visualizations</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-xs mt-1">•</span>
              <span>Try breaking complex requests into smaller parts</span>
            </li>
          </ul>
        </div>

        <div className="flex gap-2">
          {onRetry && (
            <Button onClick={onRetry} variant="outline" className="flex-1">
              <RefreshCw className="h-4 w-4 mr-2" />
              Try Again
            </Button>
          )}
          {onEditManually && (
            <Button onClick={onEditManually} variant="ghost" className="flex-1">
              Edit Manually
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

interface NetworkErrorFallbackProps {
  onRetry?: () => void;
  isOffline?: boolean;
}

/**
 * Fallback component for network errors
 */
export function NetworkErrorFallback({ 
  onRetry, 
  isOffline = false 
}: NetworkErrorFallbackProps) {
  return (
    <Card className="w-full max-w-md mx-auto border-destructive/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-destructive">
          <AlertTriangle className="h-5 w-5" />
          {isOffline ? 'Connection Lost' : 'Network Error'}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert>
          <AlertDescription>
            {isOffline 
              ? 'You appear to be offline. Please check your internet connection.'
              : 'Unable to connect to AI services. Please check your connection and try again.'
            }
          </AlertDescription>
        </Alert>

        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Lightbulb className="h-4 w-4" />
            Troubleshooting:
          </div>
          <ul className="text-sm text-muted-foreground space-y-1">
            <li className="flex items-start gap-2">
              <span className="text-xs mt-1">•</span>
              <span>Check your internet connection</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-xs mt-1">•</span>
              <span>Refresh the page</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-xs mt-1">•</span>
              <span>Try again in a few moments</span>
            </li>
          </ul>
        </div>

        {onRetry && (
          <Button onClick={onRetry} className="w-full">
            <RefreshCw className="h-4 w-4 mr-2" />
            Retry Connection
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

interface RateLimitFallbackProps {
  retryAfter?: number;
  onRetry?: () => void;
}

/**
 * Fallback component for rate limit errors
 */
export function RateLimitFallback({ 
  retryAfter, 
  onRetry 
}: RateLimitFallbackProps) {
  const [countdown, setCountdown] = React.useState(retryAfter || 60);

  React.useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  return (
    <Card className="w-full max-w-md mx-auto border-warning/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-warning">
          <AlertTriangle className="h-5 w-5" />
          Rate Limited
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert>
          <AlertDescription>
            You've reached the rate limit for AI requests. 
            {countdown > 0 && ` Please wait ${countdown} seconds before trying again.`}
          </AlertDescription>
        </Alert>

        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Lightbulb className="h-4 w-4" />
            While you wait:
          </div>
          <ul className="text-sm text-muted-foreground space-y-1">
            <li className="flex items-start gap-2">
              <span className="text-xs mt-1">•</span>
              <span>Review your existing widgets</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-xs mt-1">•</span>
              <span>Organize your dashboard layout</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-xs mt-1">•</span>
              <span>Upload additional data sources</span>
            </li>
          </ul>
        </div>

        {onRetry && (
          <Button 
            onClick={onRetry} 
            disabled={countdown > 0}
            className="w-full"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            {countdown > 0 ? `Retry in ${countdown}s` : 'Retry Now'}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * Hook to detect online/offline status
 */
export function useNetworkStatus() {
  const [isOnline, setIsOnline] = React.useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  React.useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}