"use client";

import type { LedgerView, WithdrawalView } from "@shop/core/client";
import type { ColumnDef } from "@/components/admin/DataTable";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { formatDate, money } from "@/lib/client/format";

const dateCell = (iso: string) => <span className="whitespace-nowrap">{formatDate(iso)}</span>;

/** Signed ledger amount: "+$0.15" / "-$5.00" (string only, no float math). */
function signedMoney(amount: string): string {
  const s = amount.trim();
  return s.startsWith("-") ? `-${money(s.slice(1))}` : `+${money(s.replace(/^\+/, ""))}`;
}

export const withdrawalColumns: ColumnDef<WithdrawalView>[] = [
  {
    id: "source",
    header: "Source",
    cell: ({ row }) => (
      <Badge variant={row.original.source === "DEPOSIT" ? "secondary" : "outline"}>{row.original.source}</Badge>
    ),
  },
  { id: "amount", header: "Amount", cell: ({ row }) => money(row.original.amount) },
  { accessorKey: "method", header: "Method" },
  { id: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  {
    id: "adminNote",
    header: "Admin note",
    cell: ({ row }) => row.original.adminNote ?? <span className="text-muted-foreground">-</span>,
  },
  { id: "date", header: "Date", cell: ({ row }) => dateCell(row.original.createdAt) },
];

export const ledgerColumns: ColumnDef<LedgerView>[] = [
  { accessorKey: "type", header: "Type" },
  {
    id: "account",
    header: "Account",
    cell: ({ row }) => <Badge variant="outline">{row.original.account}</Badge>,
  },
  {
    id: "amount",
    header: "Amount",
    cell: ({ row }) => {
      const neg = row.original.amount.trim().startsWith("-");
      return <span className={neg ? "text-destructive" : undefined}>{signedMoney(row.original.amount)}</span>;
    },
  },
  {
    id: "note",
    header: "Note",
    cell: ({ row }) => row.original.note ?? <span className="text-muted-foreground">-</span>,
  },
  { id: "date", header: "Date", cell: ({ row }) => dateCell(row.original.createdAt) },
];
