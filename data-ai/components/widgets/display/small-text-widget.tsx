'use client';

import React from 'react';
import { SmallTextData } from '@/lib/widgets/types';

interface SmallTextWidgetProps {
  data: SmallTextData;
  id: string;
}

export default function SmallTextWidget({ data, id }: SmallTextWidgetProps) {
  return (
    <div className="h-full w-full p-2 flex items-center justify-center">
      <div className="text-center">
        <p className="text-xs leading-relaxed text-muted-foreground">
          {data.content}
        </p>
      </div>
    </div>
  );
}