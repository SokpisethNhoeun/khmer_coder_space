"use client";

import { useRouter } from "next/navigation";
import { ORDER_STATUSES, type OrderStatusName, type OrderView } from "@shop/core/client";
import { DataTable } from "@/components/admin/DataTable";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { ORDER_STATUS_LABEL } from "@/lib/client/format";
import { orderColumns } from "./order-columns";

type Props = { orders: OrderView[]; status: OrderStatusName | null };

/** Reseller orders table with a status filter that navigates (server re-fetches with ?status=). */
export function OrdersView({ orders, status }: Props) {
  const router = useRouter();

  const onStatus = (value: string) => {
    const valid = (ORDER_STATUSES as readonly string[]).includes(value);
    router.push(valid ? `/dashboard/orders?status=${value}` : "/dashboard/orders");
  };

  const filter = (
    <NativeSelect
      size="sm"
      aria-label="Filter by status"
      value={status ?? ""}
      onChange={(e) => onStatus(e.target.value)}
    >
      <NativeSelectOption value="">All statuses</NativeSelectOption>
      {ORDER_STATUSES.map((s) => (
        <NativeSelectOption key={s} value={s}>
          {ORDER_STATUS_LABEL[s]}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );

  if (orders.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <div>{filter}</div>
        <p className="text-muted-foreground text-sm">
          {status ? `No ${ORDER_STATUS_LABEL[status].toLowerCase()} orders.` : "No orders yet."}
        </p>
      </div>
    );
  }

  return (
    <DataTable
      columns={orderColumns}
      data={orders}
      searchKey="code"
      searchPlaceholder="Search order code..."
      toolbar={filter}
    />
  );
}
