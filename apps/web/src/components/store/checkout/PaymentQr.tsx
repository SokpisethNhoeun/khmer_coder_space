"use client";
import { QrCode } from "lucide-react";

/** Demo payment QR. Only renders PNG/other image data URLs (never a remote or script URL). */
export function PaymentQr({ qrDataUrl, size = 220 }: { qrDataUrl: string; size?: number }) {
  if (!qrDataUrl.startsWith("data:image/")) {
    return (
      <div
        className="flex items-center justify-center rounded-lg border bg-muted text-muted-foreground"
        style={{ width: size, height: size }}
      >
        <QrCode className="size-8" aria-hidden />
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={qrDataUrl}
      alt="Payment QR code"
      width={size}
      height={size}
      className="rounded-lg border bg-white p-2"
    />
  );
}
