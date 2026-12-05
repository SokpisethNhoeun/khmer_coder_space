/** Minimal centered wrapper for main-host payment pages (outside the storefront shell). */
export default function PayLayout({ children }: { children: React.ReactNode }) {
  return <main className="flex min-h-svh items-center justify-center bg-background p-4">{children}</main>;
}
