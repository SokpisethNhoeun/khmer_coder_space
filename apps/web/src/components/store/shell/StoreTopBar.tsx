"use client";
import Link from "next/link";
import { Menu, ReceiptText } from "lucide-react";
import type { CustomerDTO } from "@shop/core/client";
import { Button, buttonVariants } from "@/components/ui/button";
import { useSidebar } from "@/components/ui/sidebar";
import { useStorePath } from "@/lib/client/store-path";
import { ThemeModeToggle } from "@/components/themes/theme-mode-toggle";
import { StoreSearch } from "./StoreSearch";
import { StoreUserMenu } from "./StoreUserMenu";

/** Top bar (§1.2): [menu on mobile] search · orders icon · theme toggle · avatar/name dropdown or "Log in". */
export function StoreTopBar({ customer }: { customer: CustomerDTO | null }) {
  const href = useStorePath();
  const { setOpenMobile } = useSidebar();

  return (
    <header className="bg-background/95 sticky top-0 z-20 flex h-14 items-center gap-2 border-b px-3 backdrop-blur md:px-6">
      <Button variant="ghost" size="icon-sm" className="md:hidden" onClick={() => setOpenMobile(true)} aria-label="Open menu">
        <Menu className="size-4" />
      </Button>
      <StoreSearch />
      <div className="ml-auto flex items-center gap-1">
        <Link href={href("/orders")} className={buttonVariants({ variant: "ghost", size: "icon" })} aria-label="My orders">
          <ReceiptText className="size-4" />
        </Link>
        <ThemeModeToggle />
        <StoreUserMenu customer={customer} />
      </div>
    </header>
  );
}
