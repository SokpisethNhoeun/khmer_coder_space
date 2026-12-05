import { Gem, Gift, Ticket, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const PASS = /pass|membership|welkin|supply|inter-knot|subscription/i;
const CARD = /\bcard\b|voucher card|gift/i;

/** Which icon a package gets: gift cards → Gift, passes/memberships → Ticket, currency → Gem (diamond). */
export function packageIconFor(name: string): LucideIcon {
  if (CARD.test(name)) return Gift;
  if (PASS.test(name)) return Ticket;
  return Gem;
}

/** Leading number of a currency package ("86 Diamonds" → "86"), or null for passes/cards. */
export function packageAmount(name: string): { amount: string; unit: string } | null {
  const m = /^([\d,.]+)\s+(.+)$/.exec(name.trim());
  if (!m || CARD.test(name)) return null;
  return { amount: m[1], unit: m[2] };
}

type PackageIconProps = { name: string; active?: boolean; className?: string };

/** Rounded brand-tinted tile with the package's icon. */
export function PackageIcon({ name, active = false, className }: PackageIconProps) {
  const Icon = packageIconFor(name);
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-lg transition-colors",
        active ? "bg-(--brand) text-white" : "bg-(--brand)/10 text-(--brand-text)",
        className,
      )}
    >
      <Icon className="size-5" strokeWidth={2} />
    </span>
  );
}
