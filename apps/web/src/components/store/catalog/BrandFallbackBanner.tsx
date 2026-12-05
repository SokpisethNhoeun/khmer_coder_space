"use client";
import { useState } from "react";
import { BannerFrame } from "./BannerFrame";

type BrandFallbackBannerProps = { name: string; logoUrl: string | null; welcomeText: string | null };

/** Reseller store without banners: logo (contain) in the banner card; no or broken logo → store-name tile in --brand. */
export function BrandFallbackBanner({ name, logoUrl, welcomeText }: BrandFallbackBannerProps) {
  const [logoFailed, setLogoFailed] = useState(false);

  if (!logoUrl || logoFailed) {
    return (
      <BannerFrame className="justify-center border-(--brand) bg-(--brand) text-white">
        <p className="truncate text-2xl font-semibold">{name}</p>
      </BannerFrame>
    );
  }

  return (
    <BannerFrame>
      <div className="min-w-0 flex-1 space-y-2">
        <h2 className="text-lg font-semibold sm:text-2xl">{name}</h2>
        {welcomeText ? <p className="text-muted-foreground text-sm sm:text-base">{welcomeText}</p> : null}
      </div>
      <img
        src={logoUrl}
        alt={name}
        width={320}
        height={160}
        decoding="async"
        className="h-32 w-2/5 max-w-xs shrink-0 rounded-lg object-contain sm:h-40"
        onError={() => setLogoFailed(true)}
      />
    </BannerFrame>
  );
}
