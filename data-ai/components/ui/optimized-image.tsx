"use client";

import Image from "next/image";
import { useState, useCallback } from "react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertTriangle } from "lucide-react";

interface OptimizedImageProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
  priority?: boolean;
  quality?: number;
  placeholder?: "blur" | "empty";
  blurDataURL?: string;
  sizes?: string;
  fill?: boolean;
  objectFit?: "contain" | "cover" | "fill" | "none" | "scale-down";
  objectPosition?: string;
  onLoad?: () => void;
  onError?: () => void;
  fallback?: React.ReactNode;
  showSkeleton?: boolean;
}

/**
 * Optimized image component with loading states, error handling, and performance optimizations
 */
export function OptimizedImage({
  src,
  alt,
  width,
  height,
  className,
  priority = false,
  quality = 85,
  placeholder = "empty",
  blurDataURL,
  sizes,
  fill = false,
  objectFit = "cover",
  objectPosition = "center",
  onLoad,
  onError,
  fallback,
  showSkeleton = true,
  ...props
}: OptimizedImageProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const handleLoad = useCallback(() => {
    setIsLoading(false);
    onLoad?.();
  }, [onLoad]);

  const handleError = useCallback(() => {
    setIsLoading(false);
    setHasError(true);
    onError?.();
  }, [onError]);

  // Error state
  if (hasError) {
    if (fallback) {
      return <>{fallback}</>;
    }

    return (
      <div
        className={cn(
          "flex items-center justify-center bg-muted text-muted-foreground",
          fill ? "absolute inset-0" : "",
          className
        )}
        style={fill ? {} : { width, height }}
      >
        <div className="flex flex-col items-center gap-2 p-4">
          <AlertTriangle className="h-6 w-6" />
          <span className="text-sm">Failed to load image</span>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("relative", fill ? "w-full h-full" : "", className)}>
      {/* Loading skeleton */}
      {isLoading && showSkeleton && (
        <Skeleton
          className={cn("absolute inset-0 z-10", fill ? "w-full h-full" : "")}
          style={fill ? {} : { width, height }}
        />
      )}

      {/* Optimized image */}
      <Image
        src={src}
        alt={alt}
        width={fill ? undefined : width}
        height={fill ? undefined : height}
        fill={fill}
        priority={priority}
        quality={quality}
        placeholder={placeholder}
        blurDataURL={blurDataURL}
        sizes={sizes || (fill ? "100vw" : undefined)}
        className={cn(
          "transition-opacity duration-300",
          isLoading ? "opacity-0" : "opacity-100",
          fill ? "object-cover" : ""
        )}
        style={fill ? { objectFit, objectPosition } : {}}
        onLoad={handleLoad}
        onError={handleError}
        {...props}
      />
    </div>
  );
}

/**
 * Avatar image with optimized loading and fallback
 */
export function OptimizedAvatar({
  src,
  alt,
  size = 40,
  className,
  fallbackText,
  ...props
}: {
  src?: string;
  alt: string;
  size?: number;
  className?: string;
  fallbackText?: string;
} & Omit<OptimizedImageProps, "width" | "height" | "fill">) {
  const initials =
    fallbackText ||
    alt
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);

  const fallback = (
    <div
      className={cn(
        "flex items-center justify-center bg-muted text-muted-foreground font-medium rounded-full",
        className
      )}
      style={{ width: size, height: size }}
    >
      {initials}
    </div>
  );

  if (!src) {
    return fallback;
  }

  return (
    <OptimizedImage
      src={src}
      alt={alt}
      width={size}
      height={size}
      className={cn("rounded-full", className)}
      fallback={fallback}
      quality={90}
      {...props}
    />
  );
}

/**
 * Responsive image with multiple breakpoints
 */
export function ResponsiveImage({
  src,
  alt,
  aspectRatio = "16/9",
  className,
  ...props
}: {
  src: string;
  alt: string;
  aspectRatio?: string;
  className?: string;
} & Omit<OptimizedImageProps, "width" | "height" | "fill">) {
  return (
    <div
      className={cn("relative w-full overflow-hidden", className)}
      style={{ aspectRatio }}
    >
      <OptimizedImage
        src={src}
        alt={alt}
        fill
        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        objectFit="cover"
        {...props}
      />
    </div>
  );
}

/**
 * Gallery image with lazy loading and intersection observer
 */
export function GalleryImage({
  src,
  alt,
  width,
  height,
  className,
  ...props
}: OptimizedImageProps) {
  return (
    <OptimizedImage
      src={src}
      alt={alt}
      width={width}
      height={height}
      className={cn("transition-transform hover:scale-105", className)}
      placeholder="blur"
      blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
      quality={75}
      {...props}
    />
  );
}
