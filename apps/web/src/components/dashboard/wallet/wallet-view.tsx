"use client";

import { Landmark, PiggyBank } from "lucide-react";
import type { StoreStatusName, WalletView as WalletData, WithdrawalView } from "@shop/core/client";
import { DataTable } from "@/components/admin/DataTable";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { money } from "@/lib/client/format";
import { CloseStoreDialog } from "./close-store-dialog";
import { WithdrawDialog } from "./withdraw-dialog";
import { ledgerColumns, withdrawalColumns } from "./wallet-columns";

type Props = {
  wallet: WalletData;
  withdrawals: WithdrawalView[];
  minWithdrawal: string;
  storeSlug: string;
  storeStatus: StoreStatusName;
};

/** Wallet page: deposit card (close store) + earnings card (withdraw), withdrawals and ledger tables. */
export function WalletView({ wallet, withdrawals, minWithdrawal, storeSlug, storeStatus }: Props) {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Landmark className="size-4" />
              Wallet (deposit)
            </CardTitle>
            <CardDescription>
              Refunded when you close your store. Not withdrawable while the store is active.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{money(wallet.depositBalance)}</p>
          </CardContent>
          {storeStatus === "ACTIVE" ? (
            <CardFooter>
              <CloseStoreDialog slug={storeSlug} deposit={wallet.depositBalance} />
            </CardFooter>
          ) : null}
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PiggyBank className="size-4" />
              Earnings
            </CardTitle>
            <CardDescription>Profit from delivered orders. Minimum withdrawal {money(minWithdrawal)}.</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{money(wallet.earningsBalance)}</p>
          </CardContent>
          <CardFooter>
            <WithdrawDialog earnings={wallet.earningsBalance} minWithdrawal={minWithdrawal} />
          </CardFooter>
        </Card>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Withdrawals</h2>
        {withdrawals.length === 0 ? (
          <p className="text-muted-foreground text-sm">No withdrawals yet.</p>
        ) : (
          <DataTable columns={withdrawalColumns} data={withdrawals} />
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Ledger</h2>
        {wallet.ledger.length === 0 ? (
          <p className="text-muted-foreground text-sm">No ledger entries yet.</p>
        ) : (
          <DataTable columns={ledgerColumns} data={wallet.ledger} />
        )}
      </section>
    </div>
  );
}
