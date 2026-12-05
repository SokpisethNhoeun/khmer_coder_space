import { AppError, getStaffUser } from "@shop/core";
import { handle, json } from "@/lib/api";
import { getStaffSession, requireMainHost } from "@/lib/session";

/** GET /api/auth/me — current staff user (role re-read from the DB). */
export const GET = handle(async () => {
  await requireMainHost();
  const session = await getStaffSession();
  if (!session) throw new AppError("UNAUTHORIZED", "Please log in", 401);
  const user = await getStaffUser(session.userId);
  if (!user) throw new AppError("UNAUTHORIZED", "Please log in", 401);
  return json({ user });
});
