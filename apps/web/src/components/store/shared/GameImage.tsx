"use client";
import { useState } from "react";
import { initials } from "@/lib/client/format";
import { cn } from "@/lib/utils";

type GameImageProps = { src: string | null; name: string; className?: string };

/** Square game image (object-cover, rounded-lg, 1px border). Missing or broken image → neutral initials tile. */
export function GameImage({ src, name, className }: GameImageProps) {
  const [failed, setFailed] = useState(false);
  const box = cn("aspect-square w-full overflow-hidden rounded-lg border", className);

  if (!src || failed) {
    return (
      <div className={cn(box, "bg-muted text-muted-foreground flex items-center justify-center")} aria-label={name}>
        <span className="text-lg font-semibold">{initials(name)}</span>
      </div>
    );
  }
  return (
    <div className={box}>
      <img src={src} alt={name} loading="lazy" className="size-full object-cover" onError={() => setFailed(true)} />
    </div>
  );
}
