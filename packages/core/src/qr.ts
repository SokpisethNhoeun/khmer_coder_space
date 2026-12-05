import QRCode from "qrcode";
import { payBaseUrl } from "./env";

const QR_OPTIONS = { errorCorrectionLevel: "M", margin: 2, width: 320 } as const;

/** PNG data URL. */
export async function qrDataUrl(text: string): Promise<string> {
  return QRCode.toDataURL(text, { ...QR_OPTIONS, type: "image/png" });
}

/** PNG buffer. */
export async function qrPngBuffer(text: string): Promise<Buffer> {
  return QRCode.toBuffer(text, { ...QR_OPTIONS, type: "png" });
}

/** payBaseUrl() + /pay/demo/<token>. */
export function payUrlFor(token: string): string {
  return `${payBaseUrl()}/pay/demo/${encodeURIComponent(token)}`;
}
