import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { getCatalog } from "@shop/core";
import { getCurrentStore } from "@/lib/store";
import { GamesBrowser } from "@/components/store/catalog/GamesBrowser";

export const metadata: Metadata = { title: "Games" };

const QueryParam = z.string().trim().max(60);

type GamesProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function GamesPage({ searchParams }: GamesProps) {
  const store = await getCurrentStore();
  if (!store) notFound();
  if (store.status !== "ACTIVE") return null;

  const params = await searchParams;
  const raw = Array.isArray(params.q) ? params.q[0] : params.q;
  const parsed = QueryParam.safeParse(raw ?? "");
  const initialQuery = parsed.success ? parsed.data : "";

  const games = await getCatalog(store.id);
  return <GamesBrowser games={games} initialQuery={initialQuery} />;
}
