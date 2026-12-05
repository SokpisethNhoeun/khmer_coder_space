import { randomBytes } from "node:crypto";
import { z } from "zod";
import { prisma } from "@shop/db";
import { hashPassword, verifyPassword } from "./crypto";
import { AppError } from "./errors";
import { Id, ROLES } from "./types";
import type { RoleName, StaffUserDTO, StoreStatusName } from "./types";

/** Constant cost-10 bcrypt hash of a random string, compared when no account/hash exists (equal timing). */
let dummyHashPromise: Promise<string> | null = null;
function dummyHash(): Promise<string> {
  if (!dummyHashPromise) {
    dummyHashPromise = hashPassword(randomBytes(24).toString("hex")).catch((e: unknown) => {
      dummyHashPromise = null;
      throw e;
    });
  }
  return dummyHashPromise;
}

const LoginEmail = z.string().trim().toLowerCase().max(254);
const LoginPassword = z.string().max(200);

function isRole(r: string): r is RoleName {
  return (ROLES as readonly string[]).includes(r);
}

/** Email + password; UNAUTHORIZED on mismatch; storeId for resellers. */
export async function loginStaff(email: string, password: string): Promise<{ userId: string; role: RoleName; storeId?: string }> {
  const emailR = LoginEmail.safeParse(email);
  const pwR = LoginPassword.safeParse(password);
  const normEmail = emailR.success ? emailR.data : "";
  const pw = pwR.success ? pwR.data : "";

  const user = normEmail
    ? await prisma.user.findUnique({
        where: { email: normEmail },
        select: { id: true, role: true, passwordHash: true, store: { select: { id: true } } },
      })
    : null;

  const hash = user?.passwordHash ?? (await dummyHash());
  const ok = await verifyPassword(pw, hash);
  if (!user || !user.passwordHash || !ok || !emailR.success || !pwR.success || !isRole(user.role)) {
    throw new AppError("UNAUTHORIZED", "Invalid email or password", 401);
  }
  const result: { userId: string; role: RoleName; storeId?: string } = { userId: user.id, role: user.role };
  if (user.store) result.storeId = user.store.id;
  return result;
}

/** Current staff user (role + own store) or null. */
export async function getStaffUser(userId: string): Promise<StaffUserDTO | null> {
  const idR = Id.safeParse(userId);
  if (!idR.success) return null;
  const user = await prisma.user.findUnique({
    where: { id: idR.data },
    select: { id: true, email: true, name: true, role: true, store: { select: { id: true, slug: true, status: true } } },
  });
  if (!user || !isRole(user.role)) return null;
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    storeId: user.store?.id ?? null,
    storeSlug: user.store?.slug ?? null,
    storeStatus: (user.store?.status ?? null) as StoreStatusName | null,
  };
}
