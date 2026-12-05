import type { RoleName, StaffUserDTO } from "./types";
/** Email + password; UNAUTHORIZED on mismatch; storeId for resellers. */
export async function loginStaff(email: string, password: string): Promise<{ userId: string; role: RoleName; storeId?: string }> { throw new Error("NOT_IMPLEMENTED"); }
/** Current staff user (role + own store) or null. */
export async function getStaffUser(userId: string): Promise<StaffUserDTO | null> { throw new Error("NOT_IMPLEMENTED"); }

