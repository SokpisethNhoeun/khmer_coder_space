'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronsUpDown, LogOut, Settings, ShieldCheck, Store } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar
} from '@/components/ui/sidebar';
import { UserAvatarProfile } from '@/components/user-avatar-profile';
import { areaFromPath } from '@/config/nav-config';
import { isActiveNavPath, useStaffNav } from '@/hooks/use-nav';
import { useLogout } from '@/components/layout/use-logout';
import type { NavItem, StaffArea } from '@/types';

// Active = soft pill + medium weight + primary-coloured icon (template nav styling).
const itemClass =
  'text-sidebar-foreground/80 hover:bg-sidebar-accent/30 hover:text-sidebar-foreground data-active:bg-sidebar-accent data-active:font-medium data-active:text-sidebar-accent-foreground data-active:hover:bg-sidebar-accent [&>svg]:text-sidebar-foreground/60 data-active:[&>svg:first-child]:text-sidebar-primary';
const railPadding = 'group-data-[collapsible=icon]:px-1';

export type AppSidebarProps = {
  area?: StaffArea;
  title?: string;
  user?: { name: string; email: string };
};

export default function AppSidebar({ area, title, user }: AppSidebarProps) {
  const pathname = usePathname();
  const resolvedArea = area ?? areaFromPath(pathname);
  const groups = useStaffNav(resolvedArea);
  const HeaderIcon = resolvedArea === 'admin' ? ShieldCheck : Store;
  const heading = title ?? (resolvedArea === 'admin' ? 'Admin' : 'Reseller');

  return (
    <Sidebar collapsible='icon' variant='inset'>
      <SidebarHeader className={railPadding}>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size='lg'
              render={<Link href={resolvedArea === 'admin' ? '/admin' : '/dashboard'} />}
              tooltip={heading}
            >
              <span className='bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-lg'>
                <HeaderIcon className='size-4' />
              </span>
              <span className='flex min-w-0 flex-col leading-tight'>
                <span className='truncate font-semibold'>{heading}</span>
                <span className='text-muted-foreground truncate text-xs'>
                  {resolvedArea === 'admin' ? 'Admin panel' : 'Reseller dashboard'}
                </span>
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent className='overflow-x-hidden'>
        {groups.map((group) => (
          <SidebarGroup key={group.label || 'ungrouped'} className={railPadding}>
            {group.label && (
              <SidebarGroupLabel className='group-data-[collapsible=icon]:pointer-events-none'>
                {group.label}
              </SidebarGroupLabel>
            )}
            <SidebarMenu className='gap-0.5'>
              {group.items.map((item) => (
                <NavMainItem key={item.url} item={item} pathname={pathname} />
              ))}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter className={railPadding}>
        <NavUser user={user} area={resolvedArea} />
      </SidebarFooter>
      <SidebarRail className='hover:after:bg-transparent' />
    </Sidebar>
  );
}

function NavMainItem({ item, pathname }: { item: NavItem; pathname: string }) {
  const { setOpenMobile } = useSidebar();
  const active = isActiveNavPath(pathname, item);
  const Icon = item.icon;
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        render={<Link href={item.url} aria-current={active ? 'page' : undefined} />}
        tooltip={item.title}
        isActive={active}
        className={itemClass}
        onClick={() => setOpenMobile(false)}
      >
        {Icon && <Icon />}
        <span>{item.title}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function NavUser({ user, area }: { user?: { name: string; email: string }; area: StaffArea }) {
  const { isMobile, state, setOpenMobile } = useSidebar();
  const { logout, pending } = useLogout();
  const railMenu = state === 'collapsed' && !isMobile;
  const name = user?.name || 'Account';
  const email = user?.email ?? '';

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size='lg'
                className='data-popup-open:bg-sidebar-accent data-popup-open:text-sidebar-accent-foreground'
              />
            }
          >
            <UserAvatarProfile name={name} email={email} showInfo />
            <ChevronsUpDown className='text-muted-foreground ml-auto size-4' />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className={isMobile ? 'w-(--anchor-width) min-w-60' : 'w-64'}
            side={isMobile ? 'top' : 'right'}
            align={isMobile ? 'start' : 'end'}
            sideOffset={isMobile ? 4 : railMenu ? 16 : 8}
            alignOffset={isMobile ? 0 : -8}
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className='p-0 font-normal'>
                <div className='px-1 py-1.5'>
                  <UserAvatarProfile name={name} email={email} showInfo />
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              render={<Link href={area === 'admin' ? '/admin/settings' : '/dashboard/settings'} />}
              onClick={() => setOpenMobile(false)}
            >
              <Settings />
              Settings
            </DropdownMenuItem>
            <DropdownMenuItem disabled={pending} onClick={() => void logout()}>
              <LogOut />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
