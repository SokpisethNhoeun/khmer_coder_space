import { handle, json } from "@/lib/api";
import { clearCustomerSession, requireStore } from "@/lib/session";

/** POST /api/customer/logout — clears the current store's customer cookie. */
export const POST = handle(async () => {
  await requireStore();
  await clearCustomerSession();
  return json({ ok: true });
});
