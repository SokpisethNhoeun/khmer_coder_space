"use client";
import { Loader2, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type BuyButtonProps = { disabled: boolean; loading: boolean; className?: string };

/** Submit button for the buy form (spinner while the order is being created). */
export function BuyButton({ disabled, loading, className }: BuyButtonProps) {
  return (
    <Button type="submit" size="lg" disabled={disabled || loading} className={cn("gap-2", className)}>
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ShoppingCart className="size-4" aria-hidden />}
      {loading ? "Creating order" : "Buy now"}
    </Button>
  );
}
