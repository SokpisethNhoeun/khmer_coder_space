'use client';

import { ThemeModeToggle } from './theme-mode-toggle';

/** Fixed top-right theme toggle for standalone pages that render no header. */
export function FloatingThemeToggle() {
  return (
    <div className='fixed top-3 right-3 z-40'>
      <ThemeModeToggle tooltipSide='left' className='bg-background/80 border-border border backdrop-blur' />
    </div>
  );
}
