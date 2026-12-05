'use client';
import React from 'react';
import { ActiveThemeProvider } from '@/components/themes/active-theme';
import { TooltipProvider } from '@/components/ui/tooltip';

export default function Providers({
  activeThemeValue,
  children
}: {
  activeThemeValue: string;
  children: React.ReactNode;
}) {
  return (
    <ActiveThemeProvider initialTheme={activeThemeValue}>
      <TooltipProvider>{children}</TooltipProvider>
    </ActiveThemeProvider>
  );
}
