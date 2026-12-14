import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { promoCodes } from "@/db/schema";
import { promoCodeCreateSchema } from "@/lib/promo-schema";
import { requireAdmin } from "@/lib/require-admin";

/** GET /api/admin/promo-codes — all promo codes, newest first (admin only). */
export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }
  const rows = await db
    .select()
    .from(promoCodes)
    .orderBy(desc(promoCodes.createdAt));
  return NextResponse.json(rows);
}

/**
 * POST /api/admin/promo-codes — create a promo code (admin only).
 * The body is validated with the shared promoCodeCreateSchema (the
 * code is stored uppercase). A code that already exists is a 409.
 */
export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = promoCodeCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid promo code data" },
      { status: 400 },
    );
  }
  const data = parsed.data;

  const [existing] = await db
    .select({ id: promoCodes.id })
    .from(promoCodes)
    .where(eq(promoCodes.code, data.code))
    .limit(1);
  if (existing) {
    return NextResponse.json(
      { error: `Promo code "${data.code}" already exists` },
      { status: 409 },
    );
  }

  try {
    const [created] = await db
      .insert(promoCodes)
      .values({
        code: data.code,
        discountType: data.discountType,
        discountValue: data.discountValue,
        minOrderAmount: data.minOrderAmount ?? null,
        usageLimit: data.usageLimit ?? null,
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
        active: data.active,
      })
      .returning();
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    // Unique violation race: another request created the same code
    // between the check above and this insert.
    if (
      error instanceof Error &&
      /unique|duplicate/i.test(error.message)
    ) {
      return NextResponse.json(
        { error: `Promo code "${data.code}" already exists` },
        { status: 409 },
      );
    }
    throw error;
  }
}
