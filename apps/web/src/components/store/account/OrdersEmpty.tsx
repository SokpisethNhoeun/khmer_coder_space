"use client";

import Link from "next/link";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader } from "@/components/ui/empty";
import { Button } from "@/components/ui/button";
import { useStorePath } from "@/lib/client/store-path";

export function OrdersEmpty() {
  const href = useStorePath();
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyDescription>You have no orders yet.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button nativeButton={false} render={<Link href={href("/")} />}>
          Browse games
        </Button>
      </EmptyContent>
    </Empty>
  );
}
