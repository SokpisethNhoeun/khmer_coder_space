"use client";

import type { OrderView } from "@shop/core/client";
import type { ColumnDef } from "@/components/admin/DataTable";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { formatDate, money } from "@/lib/client/format";

export const orderColumns: ColumnDef<OrderView>[] = [
  {
    accessorKey: "code",
    header: "Code",
    cell: ({ row }) => <span className="font-mono text-xs">{row.original.code}</span>,
  },
  { accessorKey: "productName", header: "Product" },
  { accessorKey: "playerDisplay", header: "Player" },
  {
    id: "customer",
    header: "Customer",
    cell: ({ row }) => row.original.customerLabel ?? <span className="text-muted-foreground">-</span>,
  },
  {
    id: "price",
    header: "Price",
    cell: ({ row }) => money(row.original.sellPrice),
  },
  {
    id: "profit",
    header: "Profit",
    cell: ({ row }) => (row.original.profit ? money(row.original.profit) : "-"),
  },
  {
    id: "status",
    header: "Status",
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
  {
    id: "date",
    header: "Date",
    cell: ({ row }) => <span className="whitespace-nowrap">{formatDate(row.original.createdAt)}</span>,
  },
];
