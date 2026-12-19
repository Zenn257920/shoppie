import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { user } from "@/db/schema";
import { requireAdmin } from "@/lib/require-admin";

/**
 * Staff management (2026-12-19) — ADMIN ONLY. Staff can verify
 * payment proofs and update order/delivery status; they can never
 * reach this route (requireAdmin, not requireAdminOrStaff), so a
 * staff account cannot promote itself or anyone else.
 *
 * GET   /api/admin/users — every account (id, name, email, phone,
 *       is_admin, is_staff, createdAt), newest first. No password
 *       hashes or session data ever leave the server.
 * PATCH /api/admin/users — { email, isStaff } or { userId, isStaff }:
 *       grant/revoke the staff flag. The person must already have a
 *       shop account (register first, then the admin flips the flag).
 *       Admins cannot be toggled here — is_admin is owner-only, set
 *       by direct DB change, exactly as before.
 */

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }
  const rows = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      isAdmin: user.is_admin,
      isStaff: user.is_staff,
      createdAt: user.createdAt,
    })
    .from(user)
    .orderBy(desc(user.createdAt));
  return NextResponse.json({ users: rows });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }
  let body: { email?: string; userId?: string; isStaff?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (typeof body.isStaff !== "boolean") {
    return NextResponse.json(
      { error: "isStaff (true/false) is required" },
      { status: 400 },
    );
  }
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const userId = typeof body.userId === "string" ? body.userId : "";
  if (!email && !userId) {
    return NextResponse.json(
      { error: "email or userId is required" },
      { status: 400 },
    );
  }
  const [target] = await db
    .select()
    .from(user)
    .where(userId ? eq(user.id, userId) : eq(user.email, email))
    .limit(1);
  if (!target) {
    return NextResponse.json(
      {
        error:
          "No account with that email. Ask them to register on the shop first, then make them staff.",
      },
      { status: 404 },
    );
  }
  if (target.is_admin) {
    return NextResponse.json(
      { error: "That account is already an admin — staff flag not needed." },
      { status: 400 },
    );
  }
  const [updated] = await db
    .update(user)
    .set({ is_staff: body.isStaff, updatedAt: new Date() })
    .where(eq(user.id, target.id))
    .returning({
      id: user.id,
      name: user.name,
      email: user.email,
      isStaff: user.is_staff,
    });
  return NextResponse.json({ user: updated });
}
