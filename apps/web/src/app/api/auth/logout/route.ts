import { handle, json } from "@/lib/api";
import { clearStaffSession } from "@/lib/session";

/** POST /api/auth/logout — clears the staff session cookie. */
export const POST = handle(async () => {
  await clearStaffSession();
  return json({ ok: true });
});
