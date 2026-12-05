import type { CSSProperties, ReactNode } from 'react';
import { cookies } from 'next/headers';
import KBar from '@/components/kbar';
import AppSidebar from '@/components/layout/app-sidebar';
import Header from '@/components/layout/header';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import type { StaffArea } from '@/types';

export type StaffShellProps = {
  area: StaffArea;
  /** Sidebar heading, e.g. the shop name (admin) or the reseller's store name. */
  title: string;
  user: { name: string; email: string };
  /** Optional notice above the page (e.g. "Your store is live" / read-only store). */
  banner?: ReactNode;
  children: ReactNode;
};

/** Staff shell for /admin and /dashboard: template sidebar + header (breadcrumbs, Cmd+K, theme, logout). */
export async function StaffShell({ area, title, user, banner, children }: StaffShellProps) {
  const cookieStore = await cookies();
  const sidebarCookie = cookieStore.get('sidebar_state')?.value;
  const defaultOpen = sidebarCookie === undefined ? true : sidebarCookie === 'true';

  return (
    <KBar area={area}>
      <SidebarProvider
        defaultOpen={defaultOpen}
        className='h-dvh'
        style={{ '--sidebar-width-icon': '2.375rem' } as CSSProperties}
      >
        <a
          href='#main-content'
          className='bg-background ring-ring sr-only rounded-md px-3 py-2 text-sm font-medium focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-50 focus:ring-2'
        >
          Skip to content
        </a>
        <AppSidebar area={area} title={title} user={user} />
        <SidebarInset
          id='main-content'
          tabIndex={-1}
          className='md:ring-foreground/10 min-h-0 min-w-0 overflow-hidden outline-none md:ring-1'
        >
          <Header />
          <div
            data-slot='page-scroller'
            className='flex min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto'
          >
            {banner ? <div className='px-4 pt-4 md:px-6'>{banner}</div> : null}
            {children}
          </div>
        </SidebarInset>
      </SidebarProvider>
    </KBar>
  );
}

export default StaffShell;
