import { z } from "zod";
import { checkSlug } from "@shop/core";
import { clientIp, handle, json, parseQuery, rateLimit } from "@/lib/api";
import { requireMainHost } from "@/lib/session";

const Query = z.object({ slug: z.string().trim().toLowerCase().max(40) });

/** GET /api/reseller/check-slug?slug= — public (needed before an account exists). */
export const GET = handle(async (req) => {
  await requireMainHost();
  rateLimit(`slug:${clientIp(req)}`, 60, 60_000);
  const { slug } = parseQuery(req, Query);
  return json(await checkSlug(slug));
});
