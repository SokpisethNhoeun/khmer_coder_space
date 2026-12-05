"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, LogIn, LogOut, UserRound } from "lucide-react";
import type { CustomerDTO } from "@shop/core/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { apiPost } from "@/lib/client/fetcher";
import { initials } from "@/lib/client/format";
import { useStorePath } from "@/lib/client/store-path";

/** Avatar + name dropdown (Account, Log out) or a "Log in" button. */
export function StoreUserMenu({ customer }: { customer: CustomerDTO | null }) {
  const router = useRouter();
  const href = useStorePath();

  if (!customer) {
    return (
      <Link href={href("/login")} className={buttonVariants({ size: "sm" })}>
        <LogIn className="size-4" />
        Log in
      </Link>
    );
  }

  const name = customer.name || customer.email || "Account";

  async function logout() {
    try {
      await apiPost("/api/customer/logout");
    } finally {
      router.replace(href("/"));
      router.refresh();
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="hover:bg-muted flex items-center gap-2 rounded-lg px-1.5 py-1 text-sm outline-none focus-visible:ring-2 focus-visible:ring-(--brand)">
        <Avatar className="size-7">
          {customer.avatarUrl && <AvatarImage src={customer.avatarUrl} alt={name} />}
          <AvatarFallback className="text-xs">{initials(name)}</AvatarFallback>
        </Avatar>
        <span className="hidden max-w-32 truncate sm:inline">{name}</span>
        <ChevronDown className="text-muted-foreground size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        {/* Base UI: a GroupLabel must live inside a Group, or opening the menu throws. */}
        <DropdownMenuGroup>
          <DropdownMenuLabel className="truncate">{name}</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push(href("/account"))}>
          <UserRound className="size-4" />
          Account
        </DropdownMenuItem>
        <DropdownMenuItem onClick={logout}>
          <LogOut className="size-4" />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
