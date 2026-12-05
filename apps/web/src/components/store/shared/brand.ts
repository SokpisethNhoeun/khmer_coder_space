/** Accent of the main store (§1.2). */
export const MAIN_BRAND = "#2563eb";

/** Only plain hex colours reach the inline <style>; anything else falls back to the main accent. */
export function safeBrandColor(color: string | null | undefined): string {
  return color && /^#[0-9a-fA-F]{3,8}$/.test(color) ? color : MAIN_BRAND;
}
