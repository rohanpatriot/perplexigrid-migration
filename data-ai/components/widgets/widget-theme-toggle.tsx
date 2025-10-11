'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Moon, Sun, Palette, Monitor } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useWidgetTheme } from './widget-theme-provider';

export function WidgetThemeToggle() {
  const { setTheme, theme } = useTheme();
  const { isDark } = useWidgetTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8">
          {isDark ? (
            <Moon className="h-4 w-4" />
          ) : (
            <Sun className="h-4 w-4" />
          )}
          <span className="sr-only">Toggle theme</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => setTheme('light')}>
          <Sun className="mr-2 h-4 w-4" />
          Light
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('dark')}>
          <Moon className="mr-2 h-4 w-4" />
          Dark
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('system')}>
          <Monitor className="mr-2 h-4 w-4" />
          System
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// Widget-specific theme customization panel
interface WidgetThemeCustomizerProps {
  onThemeChange?: (theme: string) => void;
}

export function WidgetThemeCustomizer({ onThemeChange }: WidgetThemeCustomizerProps) {
  const { theme, isDark, getChartColor, getStatusColor } = useWidgetTheme();

  const previewColors = [
    { name: 'Primary', colors: theme.chartColors.primary.slice(0, 5) },
    { name: 'Secondary', colors: theme.chartColors.secondary.slice(0, 5) },
    { name: 'Accent', colors: theme.chartColors.accent.slice(0, 5) },
  ];

  const statusColors = [
    { name: 'Success', color: getStatusColor('success') },
    { name: 'Warning', color: getStatusColor('warning') },
    { name: 'Error', color: getStatusColor('error') },
    { name: 'Info', color: getStatusColor('info') },
  ];

  return (
    <div className="p-4 space-y-4 border rounded-lg bg-card">
      <div className="flex items-center space-x-2">
        <Palette className="h-4 w-4" />
        <h3 className="text-sm font-medium">Widget Theme</h3>
      </div>

      {/* Theme mode indicator */}
      <div className="text-xs text-muted-foreground">
        Current mode: {isDark ? 'Dark' : 'Light'}
      </div>

      {/* Color palette preview */}
      <div className="space-y-3">
        {previewColors.map((palette) => (
          <div key={palette.name}>
            <div className="text-xs font-medium mb-1">{palette.name}</div>
            <div className="flex space-x-1">
              {palette.colors.map((color, index) => (
                <div
                  key={index}
                  className="w-6 h-6 rounded border border-border"
                  style={{ backgroundColor: color }}
                  title={color}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Status colors */}
      <div>
        <div className="text-xs font-medium mb-1">Status Colors</div>
        <div className="grid grid-cols-2 gap-2">
          {statusColors.map((status) => (
            <div key={status.name} className="flex items-center space-x-2">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: status.color }}
              />
              <span className="text-xs">{status.name}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Theme actions */}
      <div className="pt-2 border-t">
        <WidgetThemeToggle />
      </div>
    </div>
  );
}