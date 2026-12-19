import { eq } from "drizzle-orm";
import { db } from "@/db";
import { user } from "@/db/schema";
import { getCurrentUser } from "./auth";

/**
 * Server-side role checks. Roles are flags on the user row —
 * `is_admin` (full admin) and `is_staff` (2026-12-19: verify payment
 * proofs + update order/delivery status only). Server routes must
 * call one of these — never trust a client-sent role value or the
 * session copy alone; the DB row is re-read on every check, so
 * revoking staff takes effect on the very next request.
 *
 * Which check where (audited 2026-12-19):
 * - requireAdminOrStaff: GET /api/admin/orders,
 *   PATCH /api/admin/orders/[id], GET /api/proofs/[id] (non-owner).
 * - requireAdmin (staff get 403): products (GET/POST/PATCH/DELETE),
 *   upload-image, promo-codes, reviews, users (staff management).
 */

async function currentDbUser() {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) return null;
  const rows = await db
    .select()
    .from(user)
    .where(eq(user.id, sessionUser.id))
    .limit(1);
  return rows[0] ?? null;
}

/** The signed-in admin user, or null. */
export async function requireAdmin() {
  const row = await currentDbUser();
  if (!row || !row.is_admin) return null;
  return row;
}

/** The signed-in admin OR staff user, or null. */
export async function requireAdminOrStaff() {
  const row = await currentDbUser();
  if (!row || (!row.is_admin && !row.is_staff)) return null;
  return row;
}
