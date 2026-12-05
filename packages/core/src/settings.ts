import { prisma } from "@shop/db";
import type { Settings } from "@shop/db";
import { AppError } from "./errors";
import { money, toMoney } from "./internal";
import { SettingsInput } from "./types";
import type { SettingsView } from "./types";

const SETTINGS_ID = 1;

function toSettingsView(s: Settings): SettingsView {
  return {
    shopName: s.shopName,
    merchantName: s.merchantName,
    defaultMarkupPercent: s.defaultMarkupPercent,
    maxMarkupPercent: s.maxMarkupPercent,
    resellerDeposit: toMoney(s.resellerDeposit),
    minWithdrawal: toMoney(s.minWithdrawal),
  };
}

async function loadSettings(): Promise<Settings> {
  return prisma.settings.upsert({ where: { id: SETTINGS_ID }, update: {}, create: { id: SETTINGS_ID } });
}

/** Settings row 1 (upsert default). */
export async function getSettings(): Promise<SettingsView> {
  return toSettingsView(await loadSettings());
}

/** Admin update; maxMarkup ≥ defaultMarkup (VALIDATION). */
export async function updateSettings(input: SettingsInput): Promise<SettingsView> {
  const parsed = SettingsInput.safeParse(input);
  if (!parsed.success) throw new AppError("VALIDATION", parsed.error.issues[0]?.message ?? "Invalid settings");
  const data = parsed.data;

  const current = await loadSettings();
  const defaultMarkup = data.defaultMarkupPercent ?? current.defaultMarkupPercent;
  const maxMarkup = data.maxMarkupPercent ?? current.maxMarkupPercent;
  if (maxMarkup < defaultMarkup) {
    throw new AppError("VALIDATION", "Max markup must be greater than or equal to the default markup");
  }

  const updated = await prisma.settings.update({
    where: { id: SETTINGS_ID },
    data: {
      shopName: data.shopName,
      merchantName: data.merchantName,
      defaultMarkupPercent: data.defaultMarkupPercent,
      maxMarkupPercent: data.maxMarkupPercent,
      resellerDeposit: data.resellerDeposit === undefined ? undefined : money(data.resellerDeposit),
      minWithdrawal: data.minWithdrawal === undefined ? undefined : money(data.minWithdrawal),
    },
  });
  return toSettingsView(updated);
}
