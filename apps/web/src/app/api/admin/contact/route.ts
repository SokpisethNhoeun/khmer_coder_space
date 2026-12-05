import { getMainStore, updateStoreContact } from '@shop/core';
import { ContactInput } from '@shop/core/client';
import { handle, json, parseJson } from '@/lib/api';
import { requireAdmin } from '@/lib/session';

export const dynamic = 'force-dynamic';

/** PATCH /api/admin/contact — main-store footer contact (§4.12). Store id is always the main store, never from the body. */
export const PATCH = handle(async (req) => {
  await requireAdmin();
  const body = await parseJson(req, ContactInput);
  const main = await getMainStore();
  return json(await updateStoreContact(main.id, body));
});
