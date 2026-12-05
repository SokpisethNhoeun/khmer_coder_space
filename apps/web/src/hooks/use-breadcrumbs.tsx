'use client';

import { usePathname } from 'next/navigation';
import { useMemo } from 'react';

type BreadcrumbItem = { title: string; link: string };

/** Segment → label overrides; other segments are title-cased ("ai-logs" → "AI logs"). */
const SEGMENT_LABELS: Record<string, string> = {
  admin: 'Admin',
  dashboard: 'Dashboard',
  'ai-logs': 'AI logs',
  assistant: 'AI assistant'
};

function labelFor(segment: string): string {
  const known = SEGMENT_LABELS[segment];
  if (known) return known;
  const words = decodeURIComponent(segment).replace(/[-_]+/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function useBreadcrumbs(): BreadcrumbItem[] {
  const pathname = usePathname();
  return useMemo(() => {
    const segments = pathname.split('/').filter(Boolean);
    return segments.map((segment, index) => ({
      title: labelFor(segment),
      link: `/${segments.slice(0, index + 1).join('/')}`
    }));
  }, [pathname]);
}
