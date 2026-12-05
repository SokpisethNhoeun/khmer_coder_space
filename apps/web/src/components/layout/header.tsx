import { Separator } from '@/components/ui/separator';
import { Breadcrumbs } from '@/components/breadcrumbs';
import SearchInput from '@/components/search-input';
import { ThemeModeToggle } from '@/components/themes/theme-mode-toggle';
import { SidebarToggle } from '@/components/layout/sidebar-toggle';
import { LogoutButton } from '@/components/layout/logout-button';

export default function Header() {
  return (
    <header className='flex h-14 shrink-0 items-center gap-3 border-b px-3 md:px-4'>
      <div className='flex min-w-0 flex-1 items-center'>
        <SidebarToggle />
        <Separator
          orientation='vertical'
          className='mr-3 ml-1.5 data-vertical:h-4 data-vertical:self-center'
        />
        <Breadcrumbs />
      </div>
      <div className='flex shrink-0 items-center gap-1'>
        <SearchInput />
        <ThemeModeToggle />
        <LogoutButton />
      </div>
    </header>
  );
}
