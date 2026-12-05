import { safeBrandColor } from "@/components/store/shared/brand";

/**
 * Exposes the store accent as --brand and maps the template's primary/ring/sidebar-primary onto it,
 * so primary buttons, links, active nav and focus rings use it — also inside portals (Sheet, menus).
 * --brand-text is the brand for text/icons/rings, lightened in dark mode so dark brands stay readable.
 * The selector out-ranks the theme's [data-theme].dark rules. The colour is validated hex only.
 */
export function BrandStyle({ color }: { color: string }) {
  const c = safeBrandColor(color);
  const css = `html,html[data-theme],html[data-theme].dark{--brand:${c};--primary:${c};--primary-foreground:#ffffff;--ring:${c};--sidebar-primary:${c};--sidebar-primary-foreground:#ffffff;--brand-text:${c};}html.dark,html[data-theme].dark{--brand-text:oklch(from ${c} max(l, 0.7) c h);}`;
  return <style>{css}</style>;
}
