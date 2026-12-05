"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { OrderView, PaymentView, PlayerInput } from "@shop/core/client";
import { apiPost, FetchError } from "@/lib/client/fetcher";
import { useStorePath } from "@/lib/client/store-path";
import { loginPath } from "./buy-form";

/** Creates the order (POST /api/orders) and navigates to checkout; logged-out users go to login first. */
export function useBuy(slug: string, loggedIn: boolean) {
  const router = useRouter();
  const href = useStorePath();
  const [loading, setLoading] = useState(false);

  function goLogin(productId: string) {
    router.push(href(loginPath(slug, productId)));
  }

  async function buy(productId: string, player: PlayerInput) {
    if (!loggedIn) {
      goLogin(productId);
      return;
    }
    setLoading(true);
    try {
      const res = await apiPost<{ order: OrderView; payment: PaymentView }>("/api/orders", { productId, ...player });
      router.push(href(`/checkout/${encodeURIComponent(res.order.code)}`));
    } catch (e) {
      setLoading(false);
      if (e instanceof FetchError && e.code === "UNAUTHORIZED") goLogin(productId);
    }
  }

  return { loading, buy, goLogin };
}
