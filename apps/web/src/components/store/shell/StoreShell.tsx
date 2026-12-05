"use client";
import type { ReactNode } from "react";
import type { CustomerDTO, StorePublic } from "@shop/core/client";
import { ChatDock } from "@/components/chat/ChatDock";
import { SidebarProvider } from "@/components/ui/sidebar";
import { StoreBaseProvider } from "@/lib/client/store-path";
import { BrandStyle } from "./BrandStyle";
import { StoreFooter } from "./StoreFooter";
import { StoreSidebar } from "./StoreSidebar";
import { StoreTopBar } from "./StoreTopBar";

export type StoreShellProps = {
  store: StorePublic;
  customer: CustomerDTO | null;
  isMain: boolean;
  /** "" or "/s/<slug>" — from getStoreBase(). */
  base: string;
  children: ReactNode;
};

/**
 * Storefront shell (§1.2) on the template SidebarProvider:
 * [sidebar | top bar + page | ChatDock column] above a one-row, full-width footer.
 */
export function StoreShell({ store, customer, isMain, base, children }: StoreShellProps) {
  return (
    <StoreBaseProvider base={base}>
      <BrandStyle color={store.primaryColor} />
      <SidebarProvider className="flex-col">
        <div className="flex min-h-svh w-full">
          <StoreSidebar storeName={store.name} logoUrl={store.logoUrl} isMain={isMain} loggedIn={customer !== null} />
          <div className="flex min-w-0 flex-1 flex-col">
            <StoreTopBar customer={customer} />
            <main id="main-content" className="flex-1 px-4 py-6 md:px-6">
              {children}
            </main>
          </div>
          <ChatDock storeName={store.name} loggedIn={customer !== null} welcome={store.welcomeText ?? undefined} />
        </div>
        <StoreFooter storeName={store.name} contactTelegram={store.contactTelegram} contactPhone={store.contactPhone} />
      </SidebarProvider>
    </StoreBaseProvider>
  );
}
