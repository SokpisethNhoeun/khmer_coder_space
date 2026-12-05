'use client';
import { KBarAnimator, KBarPortal, KBarPositioner, KBarProvider, KBarSearch } from 'kbar';
import { Kbd } from '@/components/ui/kbd';
import { useRouter } from 'next/navigation';
import { useMemo } from 'react';
import RenderResults from './render-result';
import useThemeSwitching from './use-theme-switching';
import { useStaffNav } from '@/hooks/use-nav';
import type { StaffArea } from '@/types';

export default function KBar({ area, children }: { area?: StaffArea; children: React.ReactNode }) {
  const router = useRouter();
  const groups = useStaffNav(area);

  // Navigation actions from the staff nav config (Cmd+K)
  const actions = useMemo(
    () =>
      groups.flatMap((group) =>
        group.items.map((item) => ({
          id: `nav:${item.url}`,
          name: item.title,
          shortcut: item.shortcut,
          keywords: item.title.toLowerCase(),
          section: group.label || 'Navigation',
          subtitle: `Go to ${item.title}`,
          perform: () => router.push(item.url)
        }))
      ),
    [router, groups]
  );

  return (
    <KBarProvider actions={actions}>
      <KBarComponent>{children}</KBarComponent>
    </KBarProvider>
  );
}
const KBarComponent = ({ children }: { children: React.ReactNode }) => {
  useThemeSwitching();

  return (
    <>
      <KBarPortal>
        <KBarPositioner className='bg-black/10 dark:bg-black/60 supports-backdrop-filter:backdrop-blur-xs fixed inset-0 z-99999 flex items-start! justify-center p-4! pt-[14vh]!'>
          <KBarAnimator className='bg-popover text-popover-foreground ring-foreground/10 relative mx-auto w-full max-w-[600px] overflow-hidden rounded-xl shadow-lg ring-1'>
            <div className='bg-popover sticky top-0 z-10 border-b'>
              <KBarSearch className='placeholder:text-muted-foreground h-12 w-full border-none bg-transparent px-4 text-base outline-hidden focus:ring-0 focus:outline-hidden md:text-sm' />
            </div>
            <div className='h-[400px]'>
              <RenderResults />
            </div>
            <div className='text-muted-foreground bg-muted/50 flex h-10 items-center gap-4 border-t px-3 text-xs'>
              <span className='flex items-center gap-1'>
                <Kbd>↑</Kbd>
                <Kbd>↓</Kbd> navigate
              </span>
              <span className='flex items-center gap-1'>
                <Kbd>↵</Kbd> open
              </span>
              <span className='flex items-center gap-1'>
                <Kbd>esc</Kbd> close
              </span>
            </div>
          </KBarAnimator>
        </KBarPositioner>
      </KBarPortal>
      {children}
    </>
  );
};
