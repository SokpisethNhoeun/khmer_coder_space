import type { prisma, Prisma } from "@shop/db";

/** Either the root client or an interactive-transaction client. */
export type DbClient = typeof prisma | Prisma.TransactionClient;
