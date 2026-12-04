import { eq } from "drizzle-orm";
import { db } from "@/db";
import { user } from "@/db/schema";
import { getCurrentUser } from "./auth";

/**
 * The signed-in admin user, or null. Admin = the `is_admin` flag on the
 * user row (same pattern as Smart Ride). Server routes must call this —
 * never trust a client-sent admin value or the session copy alone.
 */
export async function requireAdmin() {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) return null;
  const rows = await db
    .select()
    .from(user)
    .where(eq(user.id, sessionUser.id))
    .limit(1);
  const row = rows[0];
  if (!row || !row.is_admin) return null;
  return row;
}
