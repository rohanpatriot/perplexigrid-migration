'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, ImageIcon } from 'lucide-react';
import { ImageData } from '@/lib/widgets/types';

interface ImageWidgetProps {
  data: ImageData;
  id: string;
}

export default function ImageWidget({ data, id }: ImageWidgetProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const handleLoad = () => {
    setIsLoading(false);
    setHasError(false);
  };

  const handleError = () => {
    setIsLoading(false);
    setHasError(true);
  };

  if (hasError) {
    return (
      <div className="h-full w-full flex flex-col items-center justify-center text-muted-foreground p-4">
        <AlertCircle className="h-8 w-8 mb-2" />
        <p className="text-sm text-center">Failed to load image</p>
        <p className="text-xs text-center mt-1 opacity-70">
          {data.src}
        </p>
      </div>
    );
  }

  return (
    <div className="h-full w-full relative overflow-hidden">
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="flex flex-col items-center space-y-2">
            <ImageIcon className="h-8 w-8 text-muted-foreground animate-pulse" />
            <Skeleton className="h-4 w-24" />
          </div>
        </div>
      )}
      
      <Image
        src={data.src}
        alt={data.alt || data.title}
        fill
        className="object-contain"
        onLoad={handleLoad}
        onError={handleError}
        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
      />
    </div>
  );
}