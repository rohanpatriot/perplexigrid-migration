"use client";

import React, { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';

interface FadeTransitionProps {
  show: boolean;
  children: React.ReactNode;
  className?: string;
  duration?: number;
  delay?: number;
  appear?: boolean;
  unmountOnExit?: boolean;
}

export function FadeTransition({
  show,
  children,
  className,
  duration = 300,
  delay = 0,
  appear = true,
  unmountOnExit = false,
}: FadeTransitionProps) {
  const [shouldRender, setShouldRender] = useState(show || !unmountOnExit);
  const [isVisible, setIsVisible] = useState(show && appear);

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;

    if (show) {
      setShouldRender(true);
      timeoutId = setTimeout(() => {
        setIsVisible(true);
      }, delay);
    } else {
      setIsVisible(false);
      if (unmountOnExit) {
        timeoutId = setTimeout(() => {
          setShouldRender(false);
        }, duration);
      }
    }

    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [show, delay, duration, unmountOnExit]);

  if (!shouldRender) {
    return null;
  }

  return (
    <div
      className={cn(
        'transition-opacity ease-in-out',
        isVisible ? 'opacity-100' : 'opacity-0',
        className
      )}
      style={{
        transitionDuration: `${duration}ms`,
      }}
    >
      {children}
    </div>
  );
}

interface SlideTransitionProps {
  show: boolean;
  children: React.ReactNode;
  direction?: 'up' | 'down' | 'left' | 'right';
  className?: string;
  duration?: number;
  delay?: number;
  distance?: number;
  unmountOnExit?: boolean;
}

export function SlideTransition({
  show,
  children,
  direction = 'up',
  className,
  duration = 300,
  delay = 0,
  distance = 20,
  unmountOnExit = false,
}: SlideTransitionProps) {
  const [shouldRender, setShouldRender] = useState(show || !unmountOnExit);
  const [isVisible, setIsVisible] = useState(show);

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;

    if (show) {
      setShouldRender(true);
      timeoutId = setTimeout(() => {
        setIsVisible(true);
      }, delay);
    } else {
      setIsVisible(false);
      if (unmountOnExit) {
        timeoutId = setTimeout(() => {
          setShouldRender(false);
        }, duration);
      }
    }

    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [show, delay, duration, unmountOnExit]);

  if (!shouldRender) {
    return null;
  }

  const getTransform = () => {
    if (isVisible) return 'translate3d(0, 0, 0)';
    
    switch (direction) {
      case 'up':
        return `translate3d(0, ${distance}px, 0)`;
      case 'down':
        return `translate3d(0, -${distance}px, 0)`;
      case 'left':
        return `translate3d(${distance}px, 0, 0)`;
      case 'right':
        return `translate3d(-${distance}px, 0, 0)`;
      default:
        return `translate3d(0, ${distance}px, 0)`;
    }
  };

  return (
    <div
      className={cn(
        'transition-all ease-out',
        isVisible ? 'opacity-100' : 'opacity-0',
        className
      )}
      style={{
        transform: getTransform(),
        transitionDuration: `${duration}ms`,
      }}
    >
      {children}
    </div>
  );
}

interface StaggeredTransitionProps {
  show: boolean;
  children: React.ReactNode[];
  className?: string;
  duration?: number;
  staggerDelay?: number;
  initialDelay?: number;
}

export function StaggeredTransition({
  show,
  children,
  className,
  duration = 300,
  staggerDelay = 100,
  initialDelay = 0,
}: StaggeredTransitionProps) {
  return (
    <div className={className}>
      {children.map((child, index) => (
        <FadeTransition
          key={index}
          show={show}
          duration={duration}
          delay={initialDelay + (index * staggerDelay)}
          unmountOnExit
        >
          {child}
        </FadeTransition>
      ))}
    </div>
  );
}

export type { FadeTransitionProps, SlideTransitionProps, StaggeredTransitionProps };