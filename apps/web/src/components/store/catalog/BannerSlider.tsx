"use client";
import { useState } from "react";
import type { BannerView } from "@shop/core/client";
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "@/components/ui/carousel";
import { BannerSlide } from "./BannerSlide";
import { CarouselDots } from "./CarouselDots";

/** Template carousel of banners (sorted by the caller), auto-advance off, dots underneath. */
export function BannerSlider({ banners }: { banners: BannerView[] }) {
  const [api, setApi] = useState<CarouselApi>();
  if (banners.length === 0) return null;

  return (
    <div className="space-y-3">
      <Carousel setApi={setApi} opts={{ loop: banners.length > 1 }} aria-label="Banners">
        <CarouselContent>
          {banners.map((banner, i) => (
            <CarouselItem key={banner.id}>
              <BannerSlide banner={banner} priority={i === 0} />
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>
      <CarouselDots api={api} count={banners.length} />
    </div>
  );
}
