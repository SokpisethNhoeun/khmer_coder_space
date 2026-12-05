"use client";
import { useCallback, useSyncExternalStore } from "react";
import type { CarouselApi } from "@/components/ui/carousel";
import { cn } from "@/lib/utils";

/** Dot navigation driven by the carousel api (from <Carousel setApi>). */
export function CarouselDots({ api, count }: { api: CarouselApi | undefined; count: number }) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!api) return () => {};
      api.on("select", onChange);
      api.on("reInit", onChange);
      return () => {
        api.off("select", onChange);
        api.off("reInit", onChange);
      };
    },
    [api],
  );
  const selected = useSyncExternalStore(
    subscribe,
    () => api?.selectedScrollSnap() ?? 0,
    () => 0,
  );

  if (count < 2) return null;
  return (
    <div className="flex justify-center gap-2" role="tablist" aria-label="Banner slides">
      {Array.from({ length: count }, (_, i) => (
        <button
          key={i}
          type="button"
          role="tab"
          aria-selected={i === selected}
          aria-label={`Go to slide ${i + 1}`}
          onClick={() => api?.scrollTo(i)}
          className={cn("size-2 rounded-full border", i === selected ? "border-(--brand) bg-(--brand)" : "bg-muted")}
        />
      ))}
    </div>
  );
}
