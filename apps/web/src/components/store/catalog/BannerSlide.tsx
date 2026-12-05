"use client";
import { useState } from "react";
import Link from "next/link";
import type { BannerView } from "@shop/core/client";
import { buttonVariants } from "@/components/ui/button";
import { useStorePath } from "@/lib/client/store-path";
import { BannerFrame } from "./BannerFrame";

/** One banner: title · subtitle · outline button (store-relative linkUrl) on the left, image on the right. */
export function BannerSlide({ banner, priority = false }: { banner: BannerView; priority?: boolean }) {
  const href = useStorePath();
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <BannerFrame>
      <div className="min-w-0 flex-1 space-y-2">
        <h2 className="text-lg font-semibold sm:text-2xl">{banner.title}</h2>
        {banner.subtitle ? <p className="text-muted-foreground text-sm sm:text-base">{banner.subtitle}</p> : null}
        {banner.linkUrl ? (
          <Link href={href(banner.linkUrl)} className={buttonVariants({ variant: "outline", className: "mt-2" })}>
            {banner.buttonText ?? "Shop now"}
          </Link>
        ) : null}
      </div>
      {imageFailed ? null : (
        <img
          src={banner.imageUrl}
          alt={banner.title}
          width={320}
          height={160}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          className="h-32 w-2/5 max-w-xs shrink-0 rounded-lg object-cover sm:h-40"
          onError={() => setImageFailed(true)}
        />
      )}
    </BannerFrame>
  );
}
