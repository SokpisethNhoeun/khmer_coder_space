import { z } from "zod";
import { loginStaff } from "@shop/core";
import { LoginInput, safeNextPath, type RoleName } from "@shop/core/client";
import { clientIp, handle, json, parseJson, rateLimit } from "@/lib/api";
import { requireMainHost, setStaffSession } from "@/lib/session";

const Body = LoginInput.extend({ next: z.string().max(300).optional() });

const ALLOWED_PREFIXES: Record<RoleName, readonly string[]> = {
  ADMIN: ["/admin"],
  RESELLER: ["/dashboard", "/reseller"],
};

const underPrefix = (path: string, prefix: string): boolean =>
  path === prefix || path.startsWith(`${prefix}/`) || path.startsWith(`${prefix}?`);

/** Safe local `next` only, and only inside the role's own area; otherwise the role's home. */
function redirectFor(role: RoleName, next: string | undefined): string {
  const fallback = role === "ADMIN" ? "/admin" : "/dashboard";
  const path = safeNextPath(next, fallback);
  return ALLOWED_PREFIXES[role].some((p) => underPrefix(path, p)) ? path : fallback;
}

/** POST /api/auth/login — staff email + password (5/min/IP). */
export const POST = handle(async (req) => {
  await requireMainHost();
  rateLimit(`staff-login:${clientIp(req)}`, 5, 60_000);
  const body = await parseJson(req, Body);
  const user = await loginStaff(body.email, body.password);
  await setStaffSession({ userId: user.userId, role: user.role, storeId: user.storeId });
  return json({ role: user.role, redirectTo: redirectFor(user.role, body.next) });
});
