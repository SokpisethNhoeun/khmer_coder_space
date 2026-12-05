import type { ReactNode } from "react";

type ContentSectionProps = {
  title: string;
  children: ReactNode;
};

/** One titled section of a static page: 18px heading + muted body text. */
export function ContentSection({ title, children }: ContentSectionProps) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="text-muted-foreground space-y-2 text-sm md:text-base">{children}</div>
    </section>
  );
}
