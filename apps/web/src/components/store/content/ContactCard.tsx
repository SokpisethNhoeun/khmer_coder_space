import type { LucideIcon } from "lucide-react";

type ContactCardProps = {
  icon: LucideIcon;
  label: string;
  value: string;
  /** Link target; external links (http/https) open in a new tab. Omit to show plain text. */
  href?: string | null;
};

/** One contact item: icon, label and value (optionally a link). */
export function ContactCard({ icon: Icon, label, value, href }: ContactCardProps) {
  const external = href ? /^https?:\/\//i.test(href) : false;
  return (
    <div className="flex items-center gap-3 rounded-lg border p-4">
      <Icon className="size-[18px] shrink-0 text-[var(--brand)]" aria-hidden />
      <div className="min-w-0">
        <p className="text-muted-foreground text-sm">{label}</p>
        {href ? (
          <a
            href={href}
            className="break-all text-sm font-semibold text-[var(--brand)] hover:underline md:text-base"
            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          >
            {value}
          </a>
        ) : (
          <p className="break-all text-sm font-semibold md:text-base">{value}</p>
        )}
      </div>
    </div>
  );
}
