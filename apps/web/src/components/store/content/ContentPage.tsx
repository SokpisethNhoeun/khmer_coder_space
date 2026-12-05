import type { ReactNode } from "react";

type ContentPageProps = {
  title: string;
  description?: string;
  children: ReactNode;
};

/** Center-column layout for static store pages (About, Contact, Terms, Privacy). */
export function ContentPage({ title, description, children }: ContentPageProps) {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 p-4 md:p-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">{title}</h1>
        {description ? <p className="text-muted-foreground text-sm md:text-base">{description}</p> : null}
      </header>
      {children}
    </div>
  );
}
