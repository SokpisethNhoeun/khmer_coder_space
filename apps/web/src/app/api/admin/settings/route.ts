import { getSettings, updateSettings } from '@shop/core';
import { SettingsInput } from '@shop/core/client';
import { handle, json, parseJson } from '@/lib/api';
import { requireAdmin } from '@/lib/session';

export const dynamic = 'force-dynamic';

/** GET /api/admin/settings */
export const GET = handle(async () => {
  await requireAdmin();
  return json(await getSettings());
});

/** PATCH /api/admin/settings — only fields sent are changed; maxMarkup ≥ defaultMarkup is checked in core. */
export const PATCH = handle(async (req) => {
  await requireAdmin();
  const body = await parseJson(req, SettingsInput);
  return json(await updateSettings(body));
});
