import { prisma, Prisma } from "@shop/db";
import type { z } from "zod";
import { AppError } from "./errors";
import { getEnv } from "./env";
import { iso, isoOrNull, money, toMoney } from "./internal";
import type { DbClient } from "./internal-types";
import { notify } from "./notifications";
import { StoreCloseInput, WithdrawalInput } from "./types";
import type { LedgerTypeName, WalletAccountName, WalletView, WithdrawalStatusName, WithdrawalView } from "./types";

// ───────────────────────── Private helpers ─────────────────────────

/** Ledger type per withdrawal source: [debit on request, reversal on reject]. */
const LEDGER_FOR_SOURCE: Record<WalletAccountName, { debit: LedgerTypeName; reversal: LedgerTypeName }> = {
  EARNINGS: { debit: "WITHDRAWAL", reversal: "WITHDRAWAL_REVERSAL" },
  DEPOSIT: { debit: "DEPOSIT_REFUND", reversal: "DEPOSIT_REFUND_REVERSAL" },
};

/** Store statuses from which EARNINGS may be withdrawn. SUSPENDED is allowed: suspension blocks sales, balances stay the reseller's. */
const EARNINGS_WITHDRAW_STATUSES = new Set(["ACTIVE", "SUSPENDED", "CLOSING", "CLOSED"]);

/** Fallback when the Settings row is missing (schema default). */
const DEFAULT_MIN_WITHDRAWAL = "5";

const withdrawalViewInclude = {
  store: { select: { slug: true, name: true } },
} satisfies Prisma.WithdrawalInclude;

type WithdrawalWithStore = Prisma.WithdrawalGetPayload<{ include: typeof withdrawalViewInclude }>;

function parse<S extends z.ZodType>(schema: S, input: unknown): z.infer<S> {
  const r = schema.safeParse(input);
  if (!r.success) throw new AppError("VALIDATION", r.error.issues[0]?.message ?? "Invalid input", 400);
  return r.data;
}

function toWithdrawalView(w: WithdrawalWithStore): WithdrawalView {
  return {
    id: w.id,
    storeId: w.storeId,
    storeSlug: w.store.slug,
    storeName: w.store.name,
    source: w.source as WalletAccountName,
    amount: toMoney(w.amount),
    method: w.method,
    accountInfo: w.accountInfo,
    status: w.status as WithdrawalStatusName,
    adminNote: w.adminNote,
    createdAt: iso(w.createdAt),
    processedAt: isoOrNull(w.processedAt),
  };
}

function adminWithdrawalsUrl(): string {
  return `${new URL(getEnv().PUBLIC_WEB_URL).origin}/admin/withdrawals`;
}

/**
 * Inside a tx: debit `amount` from the given balance (conditional, never below 0), create the PENDING withdrawal,
 * write the one debit ledger entry and enqueue the admin email. INSUFFICIENT_BALANCE when the balance is too low.
 */
async function createWithdrawalInTx(
  tx: Prisma.TransactionClient,
  args: {
    storeId: string;
    walletId: string;
    source: WalletAccountName;
    amount: Prisma.Decimal;
    method: string;
    accountInfo: string;
    storeSlug: string;
    resellerName: string;
  },
): Promise<WithdrawalWithStore> {
  const { storeId, walletId, source, amount } = args;
  const debited =
    source === "EARNINGS"
      ? await tx.wallet.updateMany({
          where: { storeId, earningsBalance: { gte: amount } },
          data: { earningsBalance: { decrement: amount } },
        })
      : await tx.wallet.updateMany({
          where: { storeId, depositBalance: { gte: amount } },
          data: { depositBalance: { decrement: amount } },
        });
  if (debited.count !== 1) throw new AppError("INSUFFICIENT_BALANCE", "Not enough balance for this withdrawal", 400);

  const withdrawal = await tx.withdrawal.create({
    data: { storeId, source, amount, method: args.method, accountInfo: args.accountInfo, status: "PENDING" },
    include: withdrawalViewInclude,
  });

  await tx.ledgerEntry.create({
    data: {
      walletId,
      type: LEDGER_FOR_SOURCE[source].debit,
      account: source,
      amount: amount.negated(),
      refId: withdrawal.id,
      note: source === "DEPOSIT" ? "Deposit refund requested (store close)" : "Withdrawal requested",
    },
  });

  await notify(
    {
      target: "ADMIN",
      type: "WITHDRAWAL_REQUESTED",
      storeId,
      data: {
        amount: toMoney(amount),
        source,
        storeSlug: args.storeSlug,
        resellerName: args.resellerName,
        adminUrl: adminWithdrawalsUrl(),
      },
    },
    tx,
  );

  return withdrawal;
}

/** Inside a tx: atomically claim a PENDING withdrawal for a decision. NOT_FOUND / INVALID_STATE otherwise. */
async function claimPending(
  tx: Prisma.TransactionClient,
  id: string,
  status: "PAID" | "REJECTED",
  note: string | null,
): Promise<WithdrawalWithStore> {
  const claimed = await tx.withdrawal.updateMany({
    where: { id, status: "PENDING" },
    data: { status, adminNote: note, processedAt: new Date() },
  });
  const w = await tx.withdrawal.findUnique({ where: { id }, include: withdrawalViewInclude });
  if (!w) throw new AppError("NOT_FOUND", "Withdrawal not found", 404);
  if (claimed.count !== 1) throw new AppError("INVALID_STATE", "This withdrawal was already processed", 409);
  return w;
}

async function loadResellerStore(db: DbClient, storeId: string) {
  const store = await db.store.findUnique({
    where: { id: storeId },
    select: { id: true, slug: true, name: true, isMain: true, status: true, owner: { select: { name: true } }, wallet: { select: { id: true, depositBalance: true } } },
  });
  if (!store) throw new AppError("NOT_FOUND", "Store not found", 404);
  if (store.isMain) throw new AppError("FORBIDDEN", "The main store has no wallet", 403);
  if (!store.wallet) throw new AppError("NOT_FOUND", "Wallet not found", 404);
  return { ...store, wallet: store.wallet };
}

function cleanNote(note: string | undefined | null): string | null {
  const t = (note ?? "").trim().slice(0, 500);
  return t === "" ? null : t;
}

// ───────────────────────── Public API ─────────────────────────

/** Both balances + last 100 ledger entries. */
export async function getWallet(storeId: string): Promise<WalletView> {
  const wallet = await prisma.wallet.findUnique({
    where: { storeId },
    include: { ledger: { orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 100 } },
  });
  if (!wallet) throw new AppError("NOT_FOUND", "Wallet not found", 404);
  return {
    depositBalance: toMoney(wallet.depositBalance),
    earningsBalance: toMoney(wallet.earningsBalance),
    ledger: wallet.ledger.map((e) => ({
      id: e.id,
      type: e.type as LedgerTypeName,
      account: e.account as WalletAccountName,
      amount: toMoney(e.amount),
      refId: e.refId,
      note: e.note,
      createdAt: iso(e.createdAt),
    })),
  };
}

/** EARNINGS only; ≥ min; updateMany gte debit + ledger + email in one tx. */
export async function requestWithdrawal(storeId: string, input: { amount: string; method: string; accountInfo: string }): Promise<WithdrawalView> {
  const data = parse(WithdrawalInput, input);
  const amount = money(data.amount);
  if (amount.lte(0)) throw new AppError("VALIDATION", "Amount must be greater than 0", 400);

  const settings = await prisma.settings.findUnique({ where: { id: 1 }, select: { minWithdrawal: true } });
  const min = money(settings?.minWithdrawal ?? DEFAULT_MIN_WITHDRAWAL);
  if (amount.lt(min)) throw new AppError("VALIDATION", `Minimum withdrawal is $${toMoney(min)}`, 400);

  const w = await prisma.$transaction(async (tx) => {
    const store = await loadResellerStore(tx, storeId);
    if (!EARNINGS_WITHDRAW_STATUSES.has(store.status)) {
      throw new AppError("INVALID_STATE", "Withdrawals are not available for this store yet", 409);
    }
    return createWithdrawalInTx(tx, {
      storeId,
      walletId: store.wallet.id,
      source: "EARNINGS",
      amount,
      method: data.method,
      accountInfo: data.accountInfo,
      storeSlug: store.slug,
      resellerName: store.owner?.name ?? store.name,
    });
  });
  return toWithdrawalView(w);
}

/** confirmSlug = slug; ACTIVE → CLOSING + DEPOSIT withdrawal + debit. */
export async function requestStoreClose(storeId: string, input: { method: string; accountInfo: string; confirmSlug: string }): Promise<WithdrawalView> {
  const data = parse(StoreCloseInput, input);

  const w = await prisma.$transaction(async (tx) => {
    const store = await loadResellerStore(tx, storeId);
    if (data.confirmSlug !== store.slug) {
      throw new AppError("VALIDATION", "Type your store subdomain exactly to confirm", 400);
    }
    const closing = await tx.store.updateMany({
      where: { id: storeId, status: "ACTIVE", isMain: false },
      data: { status: "CLOSING" },
    });
    if (closing.count !== 1) throw new AppError("INVALID_STATE", "Only an active store can be closed", 409);

    const amount = money(store.wallet.depositBalance);
    if (amount.lte(0)) throw new AppError("INSUFFICIENT_BALANCE", "There is no deposit to refund", 400);

    return createWithdrawalInTx(tx, {
      storeId,
      walletId: store.wallet.id,
      source: "DEPOSIT",
      amount,
      method: data.method,
      accountInfo: data.accountInfo,
      storeSlug: store.slug,
      resellerName: store.owner?.name ?? store.name,
    });
  });
  return toWithdrawalView(w);
}

/** Admin list (or a store's own). */
export async function listWithdrawals(filter?: { storeId?: string; status?: WithdrawalStatusName }): Promise<WithdrawalView[]> {
  const where: Prisma.WithdrawalWhereInput = {};
  if (filter?.storeId) where.storeId = filter.storeId;
  if (filter?.status) where.status = filter.status;
  const rows = await prisma.withdrawal.findMany({
    where,
    include: withdrawalViewInclude,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 500,
  });
  return rows.map(toWithdrawalView);
}

/** PENDING → PAID; DEPOSIT → store CLOSED. */
export async function markWithdrawalPaid(id: string, note?: string): Promise<void> {
  const adminNote = cleanNote(note);
  await prisma.$transaction(async (tx) => {
    const w = await claimPending(tx, id, "PAID", adminNote);
    const source = w.source as WalletAccountName;

    if (source === "DEPOSIT") {
      const closed = await tx.store.updateMany({
        where: { id: w.storeId, status: "CLOSING" },
        data: { status: "CLOSED" },
      });
      if (closed.count !== 1) throw new AppError("INVALID_STATE", "The store is not closing", 409);
      await notify({ target: "STORE_OWNER", type: "STORE_CLOSED", storeId: w.storeId, data: { storeSlug: w.store.slug } }, tx);
    }

    await notify(
      {
        target: "STORE_OWNER",
        type: "WITHDRAWAL_PAID",
        storeId: w.storeId,
        data: { amount: toMoney(w.amount), source, note: adminNote ?? "" },
      },
      tx,
    );
  });
}

/** PENDING → REJECTED + reversal (+ACTIVE for DEPOSIT). */
export async function rejectWithdrawal(id: string, note: string): Promise<void> {
  const adminNote = cleanNote(note);
  if (!adminNote) throw new AppError("VALIDATION", "A note is required to reject a withdrawal", 400);

  await prisma.$transaction(async (tx) => {
    const w = await claimPending(tx, id, "REJECTED", adminNote);
    const source = w.source as WalletAccountName;
    const amount = money(w.amount);

    const credited =
      source === "EARNINGS"
        ? await tx.wallet.updateMany({ where: { storeId: w.storeId }, data: { earningsBalance: { increment: amount } } })
        : await tx.wallet.updateMany({ where: { storeId: w.storeId }, data: { depositBalance: { increment: amount } } });
    if (credited.count !== 1) throw new AppError("NOT_FOUND", "Wallet not found", 404);

    const wallet = await tx.wallet.findUnique({ where: { storeId: w.storeId }, select: { id: true } });
    if (!wallet) throw new AppError("NOT_FOUND", "Wallet not found", 404);

    await tx.ledgerEntry.create({
      data: {
        walletId: wallet.id,
        type: LEDGER_FOR_SOURCE[source].reversal,
        account: source,
        amount,
        refId: w.id,
        note: source === "DEPOSIT" ? "Store close rejected — deposit restored" : "Withdrawal rejected — earnings restored",
      },
    });

    if (source === "DEPOSIT") {
      const reopened = await tx.store.updateMany({
        where: { id: w.storeId, status: "CLOSING" },
        data: { status: "ACTIVE" },
      });
      if (reopened.count !== 1) throw new AppError("INVALID_STATE", "The store is not closing", 409);
    }

    await notify(
      {
        target: "STORE_OWNER",
        type: "WITHDRAWAL_REJECTED",
        storeId: w.storeId,
        data: { amount: toMoney(amount), source, note: adminNote },
      },
      tx,
    );
  });
}
