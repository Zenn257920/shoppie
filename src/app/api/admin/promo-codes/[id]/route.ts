import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { promoCodes } from "@/db/schema";
import { promoCodePatchSchema } from "@/lib/promo-schema";
import { requireAdmin } from "@/lib/require-admin";

/**
 * PATCH /api/admin/promo-codes/[id] — partial update (admin only),
 * including the active on/off toggle. The code itself is immutable
 * (not in the patch schema — orders snapshot the code text). Null
 * clears minOrderAmount / usageLimit / expiresAt.
 */
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }
  const { id } = await params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = promoCodePatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid promo code data" },
      { status: 400 },
    );
  }
  const data = parsed.data;

  const [existing] = await db
    .select()
    .from(promoCodes)
    .where(eq(promoCodes.id, id))
    .limit(1);
  if (!existing) {
    return NextResponse.json({ error: "Promo code not found" }, { status: 404 });
  }

  // Percent ≤ 100 must hold for the merged row too — a patch may
  // change only the type or only the value (the schema refine only
  // sees the fields present in the body).
  const mergedType = data.discountType ?? existing.discountType;
  const mergedValue = data.discountValue ?? existing.discountValue;
  if (mergedType === "percent" && mergedValue > 100) {
    return NextResponse.json(
      { error: "Percent discount cannot be more than 100" },
      { status: 400 },
    );
  }

  const updates: Partial<typeof promoCodes.$inferInsert> = {};
  if (data.discountType !== undefined) updates.discountType = data.discountType;
  if (data.discountValue !== undefined) updates.discountValue = data.discountValue;
  if (data.minOrderAmount !== undefined) updates.minOrderAmount = data.minOrderAmount;
  if (data.usageLimit !== undefined) updates.usageLimit = data.usageLimit;
  if (data.expiresAt !== undefined) {
    updates.expiresAt = data.expiresAt ? new Date(data.expiresAt) : null;
  }
  if (data.active !== undefined) updates.active = data.active;

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(existing);
  }
  const [updated] = await db
    .update(promoCodes)
    .set(updates)
    .where(eq(promoCodes.id, id))
    .returning();
  return NextResponse.json(updated);
}

/**
 * DELETE /api/admin/promo-codes/[id] — only a never-used code can be
 * deleted. A used code stays for the order history; deactivate it
 * instead (PATCH active=false).
 */
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }
  const { id } = await params;

  const [existing] = await db
    .select()
    .from(promoCodes)
    .where(eq(promoCodes.id, id))
    .limit(1);
  if (!existing) {
    return NextResponse.json({ error: "Promo code not found" }, { status: 404 });
  }
  if (existing.usedCount > 0) {
    return NextResponse.json(
      {
        error:
          "This promo code has already been used — deactivate it instead of deleting.",
      },
      { status: 400 },
    );
  }

  await db.delete(promoCodes).where(eq(promoCodes.id, id));
  return NextResponse.json({ ok: true, code: existing.code });
}
