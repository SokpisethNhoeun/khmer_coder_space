/**
 * Seed — LOCAL DEMO DATA ONLY. Catalog (games, packages, banners, image URLs) comes from
 * <repo root>/seed-data/catalog.json. Re-runnable: everything is upserted by unique keys.
 * Demo accounts (LOCAL DEMO ONLY): admin ahboy5518@gmail.com (ADMIN_PASSWORD), reseller ahboy5519@gmail.com + customer ahboy551819@gmail.com
 * (DEMO_PASSWORD) — both default "sethadmin". Every run RE-APPLIES these passwords, so change them in .env + re-seed before sharing a public URL.
 */
import { config } from "dotenv";
config({ path: "../../.env" });

import { readFileSync } from "node:fs";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, Prisma } from "../src/generated/prisma/client";
import { seedDemoData } from "./seed-demo";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

// ───────────────────────── catalog.json schema ─────────────────────────
const Money = z.string().regex(/^\d{1,8}\.\d{2}$/);
const Catalog = z.object({
  version: z.literal(1),
  games: z
    .array(
      z.object({
        slug: z.string().regex(/^[a-z0-9-]{2,40}$/),
        name: z.string().min(1),
        category: z.enum(["MOBILE", "PC", "VOUCHER"]),
        inputPreset: z.enum(["PLAYER_ID", "PLAYER_ID_ZONE", "UID_SERVER", "RIOT_ID", "PLAYER_TAG", "NONE"]),
        popular: z.boolean(),
        sortOrder: z.number().int().min(0),
        currencyName: z.string().nullable(),
        tagline: z.string().max(60).nullable().optional(),
        aliases: z.array(z.string().min(1)),
        imageUrl: z.string().min(1).nullable().optional(),
        packages: z.array(z.object({ name: z.string().min(1), basePrice: Money })).min(1),
      }),
    )
    .min(1),
  banners: z
    .array(
      z.object({
        title: z.string().min(1),
        subtitle: z.string().optional(),
        imageUrl: z.string().min(1),
        linkUrl: z.string().optional(),
        buttonText: z.string().optional(),
        sortOrder: z.number().int().min(0),
        active: z.boolean(),
      }),
    )
    .default([]),
});

// packages/db/prisma/seed.ts → repo root is three levels up
const catalogPath = new URL("../../../seed-data/catalog.json", import.meta.url);
const catalog = Catalog.parse(JSON.parse(readFileSync(catalogPath, "utf8")));

/** Half-up rounding to 2 decimal places using Decimal (never float). */
function roundMoney(d: Prisma.Decimal): Prisma.Decimal {
  return d.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

/** Deterministic product id so the seed stays re-runnable (Product has no natural unique key). */
function productId(gameSlug: string, index: number): string {
  return `seed_${gameSlug.replace(/-/g, "_")}_${index}`;
}

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL || "ahboy5518@gmail.com").toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "sethadmin";
  const DEMO_PASSWORD = process.env.DEMO_PASSWORD || "sethadmin";

  // 1) Settings row
  const settings = await prisma.settings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });

  // 2) Admin user
  const adminHash = await bcrypt.hash(adminPassword, 10);
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: "ADMIN", passwordHash: adminHash },
    create: { email: adminEmail, passwordHash: adminHash, name: "Admin", role: "ADMIN", emailVerifiedAt: new Date() },
  });

  // 3) Main store
  const mainStore = await prisma.store.upsert({
    where: { slug: "main" },
    update: { isMain: true },
    create: {
      slug: "main", name: settings.shopName, isMain: true, status: "ACTIVE", ownerId: null,
      contactTelegram: "012 345 678", contactPhone: "023 456 789",
    },
  });

  // 4) Games + products from catalog.json (sortOrder from the file; popular shown first by the UI)
  const products: { id: string; basePrice: Prisma.Decimal }[] = [];
  for (const g of catalog.games) {
    const data = {
      name: g.name, category: g.category, inputPreset: g.inputPreset, popular: g.popular, aliases: g.aliases,
      currencyName: g.currencyName, tagline: g.tagline ?? null, imageUrl: g.imageUrl ?? null, sortOrder: g.sortOrder,
    };
    const game = await prisma.game.upsert({
      where: { slug: g.slug },
      update: data,
      create: { slug: g.slug, active: true, ...data },
    });
    for (const [pi, pkg] of g.packages.entries()) {
      const id = productId(g.slug, pi);
      const basePrice = new Prisma.Decimal(pkg.basePrice);
      await prisma.product.upsert({
        where: { id },
        update: { name: pkg.name, basePrice, sortOrder: pi },
        create: { id, gameId: game.id, name: pkg.name, basePrice, sortOrder: pi, active: true },
      });
      products.push({ id, basePrice });
    }
  }

  // 5) Main-store banners from catalog.json (deterministic ids → re-runnable)
  for (const [i, b] of catalog.banners.entries()) {
    const id = `seed_banner_main_${i}`;
    const data = {
      title: b.title, subtitle: b.subtitle ?? null, imageUrl: b.imageUrl, linkUrl: b.linkUrl ?? null,
      buttonText: b.buttonText ?? null, sortOrder: b.sortOrder, active: b.active,
    };
    await prisma.banner.upsert({ where: { id }, update: data, create: { id, storeId: mainStore.id, ...data } });
  }

  // 6) Demo reseller (LOCAL DEMO ONLY). No banners → its store shows its logo / name tile (§4.12).
  const resellerHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const reseller = await prisma.user.upsert({
    where: { email: "ahboy5519@gmail.com" },
    update: { passwordHash: resellerHash },
    create: {
      email: "ahboy5519@gmail.com", passwordHash: resellerHash, name: "Demo Reseller", phone: "012345678",
      role: "RESELLER", emailVerifiedAt: new Date(),
    },
  });
  const demoStore = await prisma.store.upsert({
    where: { slug: "demo" },
    update: {},
    create: {
      slug: "demo", name: "Demo Gaming Store", status: "ACTIVE", ownerId: reseller.id,
      contactTelegram: "098 765 432",
    },
  });

  const deposit = new Prisma.Decimal("5.00");
  await prisma.$transaction(async (tx) => {
    const wallet = await tx.wallet.upsert({
      where: { storeId: demoStore.id },
      update: {},
      create: { storeId: demoStore.id, depositBalance: 0, earningsBalance: 0 },
    });
    const refId = `seed-deposit-${demoStore.id}`;
    const existing = await tx.ledgerEntry.findUnique({ where: { type_refId: { type: "DEPOSIT", refId } } });
    if (!existing) {
      await tx.ledgerEntry.create({
        data: { walletId: wallet.id, type: "DEPOSIT", account: "DEPOSIT", amount: deposit, refId, note: "Demo signup deposit (seed)" },
      });
      await tx.wallet.update({ where: { id: wallet.id }, data: { depositBalance: { increment: deposit } } });
    }
  });

  // 7) Demo customer (LOCAL DEMO ONLY) — customers are per store, so seed the same login on main AND demo
  const customerHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  for (const store of [mainStore, demoStore]) {
    await prisma.customer.upsert({
      where: { storeId_email: { storeId: store.id, email: "ahboy551819@gmail.com" } },
      update: { passwordHash: customerHash },
      create: {
        storeId: store.id, email: "ahboy551819@gmail.com", name: "Demo Customer",
        passwordHash: customerHash, emailVerifiedAt: new Date(),
      },
    });
  }

  const markup = new Prisma.Decimal("1.10");
  for (const p of products) {
    const price = roundMoney(p.basePrice.mul(markup));
    await prisma.storeProductPrice.upsert({
      where: { storeId_productId: { storeId: demoStore.id, productId: p.id } },
      update: { price },
      create: { storeId: demoStore.id, productId: p.id, price },
    });
  }

  await seedDemoData(prisma, DEMO_PASSWORD);

  console.log(`Seed done: ${catalog.games.length} games, ${products.length} products, ${catalog.banners.length} banners, main + demo stores, demo admin/reseller/customer accounts.`);
}

main()
  .catch((e) => {
    console.error("Seed failed:", e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
