import { Gamepad2, Headset, House, Info, ReceiptText, type LucideIcon } from "lucide-react";

export type StoreNavItem = { title: string; path: string; icon: LucideIcon };

/** Store-relative paths; StoreSidebar adds the store base with useStorePath(). */
export const storeNav: StoreNavItem[] = [
  { title: "Home", path: "/", icon: House },
  { title: "Games", path: "/games", icon: Gamepad2 },
  { title: "My orders", path: "/orders", icon: ReceiptText },
  { title: "About", path: "/about", icon: Info },
  { title: "Contact", path: "/contact", icon: Headset },
];

/** Active when the store-relative pathname equals the item path or is below it ("/" only matches exactly). */
export function isNavActive(itemPath: string, relativePath: string): boolean {
  if (itemPath === "/") return relativePath === "/";
  return relativePath === itemPath || relativePath.startsWith(`${itemPath}/`);
}
