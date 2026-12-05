"use client";

import Link from "next/link";
import { ReceiptText } from "lucide-react";
import type { AccountView } from "@shop/core/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useStorePath } from "@/lib/client/store-path";
import { BecomeResellerCard } from "./BecomeResellerCard";
import { LogoutButton } from "./LogoutButton";
import { SetPasswordForm } from "./SetPasswordForm";
import { SignInMethods } from "./SignInMethods";

/** Customer account page body. `isMain` gates the §4.13 "Become a reseller" entry (never on reseller stores). */
export function AccountPanel({ account, isMain }: { account: AccountView; isMain: boolean }) {
  const href = useStorePath();

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>{account.name ?? "Customer"}</CardTitle>
          <CardDescription>{account.maskedEmail}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <h2 className="text-sm font-semibold">Sign-in methods</h2>
            <SignInMethods account={account} />
          </div>
          <Separator />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" nativeButton={false} render={<Link href={href("/orders")} />}>
              <ReceiptText className="size-4" />
              My orders
            </Button>
            <LogoutButton />
          </div>
        </CardContent>
      </Card>

      {!account.hasPassword ? (
        <Card>
          <CardHeader>
            <CardTitle>Add a password</CardTitle>
            <CardDescription>You sign in with Google. Add a password to also log in with your email.</CardDescription>
          </CardHeader>
          <CardContent>
            <SetPasswordForm />
          </CardContent>
        </Card>
      ) : null}

      {isMain ? <BecomeResellerCard /> : null}
    </div>
  );
}
