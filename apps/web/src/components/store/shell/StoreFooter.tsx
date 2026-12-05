"use client";
import Link from "next/link";
import { Phone, Send } from "lucide-react";
import { useStorePath } from "@/lib/client/store-path";

const PAYMENT_BADGES = ["KHQR", "ABA", "ACLEDA", "Wing"];

type StoreFooterProps = { storeName: string; contactTelegram: string | null; contactPhone: string | null };

/** ONE row (§1.2): © store · Terms · Privacy · Telegram · Phone · payment badges right. Empty contacts are hidden. */
export function StoreFooter({ storeName, contactTelegram, contactPhone }: StoreFooterProps) {
  const href = useStorePath();
  const tel = contactPhone ? contactPhone.replace(/[^\d+]/g, "") : "";

  return (
    <footer className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-2 border-t px-4 py-3 text-sm md:px-6">
      <span>© {storeName}</span>
      <Link href={href("/terms")} className="hover:text-foreground">
        Terms
      </Link>
      <Link href={href("/privacy")} className="hover:text-foreground">
        Privacy
      </Link>
      {contactTelegram && (
        <span className="flex items-center gap-1.5">
          <Send className="size-4" />
          {contactTelegram}
        </span>
      )}
      {contactPhone && (
        <a href={`tel:${tel}`} className="hover:text-foreground flex items-center gap-1.5">
          <Phone className="size-4" />
          {contactPhone}
        </a>
      )}
      <div className="ml-auto flex flex-wrap items-center gap-1.5">
        {PAYMENT_BADGES.map((b) => (
          <span key={b} className="rounded-md border px-2 py-0.5 text-xs font-semibold">
            {b}
          </span>
        ))}
      </div>
    </footer>
  );
}
