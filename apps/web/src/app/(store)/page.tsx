import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { getCatalog, listBanners } from "@shop/core";
import { getCurrentStore, storeHref } from "@/lib/store";
import { CatalogView } from "@/components/store/catalog/CatalogView";

const ProductParam = z.string().trim().min(1).max(64);

type HomeProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function HomePage({ searchParams }: HomeProps) {
  const store = await getCurrentStore();
  if (!store) notFound();
  if (store.status !== "ACTIVE") return null;

  const params = await searchParams;
  const rawProduct = params.product;
  if (rawProduct !== undefined) {
    const parsed = ProductParam.safeParse(Array.isArray(rawProduct) ? rawProduct[0] : rawProduct);
    if (parsed.success) {
      const id = parsed.data;
      const catalog = await getCatalog(store.id);
      const game = catalog.find((g) => g.packages.some((p) => p.id === id));
      if (game) redirect(await storeHref(`/game/${game.slug}?package=${encodeURIComponent(id)}`));
    }
    redirect(await storeHref("/"));
  }

  const [games, banners] = await Promise.all([getCatalog(store.id), listBanners(store.id, { activeOnly: true })]);
  const sortedBanners = [...banners].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <CatalogView
      games={games}
      banners={sortedBanners}
      store={{ name: store.name, logoUrl: store.logoUrl, isMain: store.isMain, welcomeText: store.welcomeText }}
    />
  );
}
