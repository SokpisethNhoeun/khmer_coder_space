'use client';

import * as React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';

import { Button } from '@/components/ui/button';
import { Kbd } from '@/components/ui/kbd';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { useMounted } from './use-mounted';

type ThemeModeToggleProps = {
  className?: string;
  /** Listen for Cmd/Ctrl+Shift+D. Render only one toggle with the shortcut per page. */
  shortcut?: boolean;
  /** Tooltip side; the floating toggle sits in a corner and opens it below. */
  tooltipSide?: 'top' | 'bottom' | 'left' | 'right';
};

function isEditableTarget(target: EventTarget | null) {
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    (target instanceof HTMLElement && target.isContentEditable)
  );
}

/**
 * Light/dark icon button (§1.2: light by default, dark via toggle). Switches instantly
 * (no decorative animation). Until mounted the theme is unknown on the server, so a
 * stable, icon-less placeholder of the same size is rendered to avoid a hydration mismatch.
 */
export function ThemeModeToggle({
  className,
  shortcut = true,
  tooltipSide = 'bottom'
}: ThemeModeToggleProps) {
  const { setTheme, resolvedTheme } = useTheme();
  const mounted = useMounted();
  const isDark = resolvedTheme === 'dark';

  const toggle = React.useCallback(() => {
    setTheme(isDark ? 'light' : 'dark');
  }, [isDark, setTheme]);

  React.useEffect(() => {
    if (!shortcut) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'd' || !e.shiftKey || !(e.metaKey || e.ctrlKey)) return;
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
      toggle();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shortcut, toggle]);

  const buttonClass = cn('text-muted-foreground hover:text-foreground', className);

  if (!mounted) {
    return (
      <Button variant='ghost' size='icon' className={buttonClass} aria-label='Toggle theme' disabled>
        <span className='size-4' aria-hidden />
      </Button>
    );
  }

  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';
  const Icon = isDark ? Sun : Moon;

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant='ghost'
            size='icon'
            className={buttonClass}
            onClick={toggle}
            aria-label={label}
          />
        }
      >
        <Icon className='size-4' aria-hidden />
      </TooltipTrigger>
      <TooltipContent side={tooltipSide}>
        {label}
        {shortcut ? <Kbd className='ml-1.5'>Ctrl Shift D</Kbd> : null}
      </TooltipContent>
    </Tooltip>
  );
}
