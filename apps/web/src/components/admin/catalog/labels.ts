import type { GameCategoryName, InputPresetName } from '@shop/core/client';

export const CATEGORY_LABELS: Record<GameCategoryName, string> = {
  MOBILE: 'Mobile',
  PC: 'PC',
  VOUCHER: 'Voucher'
};

export const PRESET_LABELS: Record<InputPresetName, string> = {
  PLAYER_ID: 'Player ID',
  PLAYER_ID_ZONE: 'Player ID + Zone',
  UID_SERVER: 'UID + Server',
  RIOT_ID: 'Riot ID',
  PLAYER_TAG: 'Player Tag',
  NONE: 'None (voucher)'
};

/** "mlbb, ml, mobile legends" → ["mlbb", "ml", "mobile legends"] (trimmed, no empties, no duplicates). */
export function parseAliases(text: string): string[] {
  const seen = new Set<string>();
  for (const part of text.split(',')) {
    const a = part.trim();
    if (a) seen.add(a);
  }
  return [...seen];
}
