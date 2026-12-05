"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { stripStoreBase } from "@shop/core/client";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { StoreMark } from "@/components/store/shared/StoreMark";
import { useStoreBase, useStorePath } from "@/lib/client/store-path";
import { BecomeResellerCard } from "./BecomeResellerCard";
import { isNavActive, storeNav } from "./nav";

const itemClass =
  "text-sidebar-foreground/80 hover:bg-sidebar-accent/40 data-active:bg-sidebar-accent data-active:font-semibold data-active:text-sidebar-accent-foreground data-active:[&>svg]:text-(--brand-text)";

type StoreSidebarProps = { storeName: string; logoUrl: string | null; isMain: boolean; loggedIn: boolean };

/** Left sidebar (§1.2): logo/name mark, nav, "Become a reseller" card on the main store. Sheet on mobile. */
export function StoreSidebar({ storeName, logoUrl, isMain, loggedIn }: StoreSidebarProps) {
  const base = useStoreBase();
  const href = useStorePath();
  const relative = stripStoreBase(base, usePathname() ?? "/");
  const { isMobile, setOpenMobile } = useSidebar();
  const close = () => {
    if (isMobile) setOpenMobile(false);
  };

  return (
    <Sidebar
      collapsible={isMobile ? "offcanvas" : "none"}
      className="sticky top-0 hidden h-svh shrink-0 border-r md:flex"
    >
      <SidebarHeader className="px-3 py-3">
        <Link href={href("/")} onClick={close} className="flex min-w-0 items-center gap-2">
          <StoreMark name={storeName} logoUrl={logoUrl} />
          <span className="truncate text-sm font-semibold">{storeName}</span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu className="gap-0.5">
            {storeNav.map((item) => (
              <SidebarMenuItem key={item.path}>
                <SidebarMenuButton
                  isActive={isNavActive(item.path, relative)}
                  className={itemClass}
                  render={<Link href={href(item.path)} onClick={close} />}
                >
                  <item.icon className="size-4" />
                  <span>{item.title}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      {isMain && (
        <SidebarFooter className="p-3">
          <BecomeResellerCard loggedIn={loggedIn} />
        </SidebarFooter>
      )}
    </Sidebar>
  );
}
