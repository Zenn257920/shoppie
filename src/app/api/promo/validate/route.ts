import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  PROMO_ERRORS,
  findPromoByCode,
  normalizePromoCode,
  validatePromo,
} from "@/lib/promo";

/**
 * POST /api/promo/validate — preview a promo code at checkout.
 * Signed-in accounts only (401 for guests, same as checkout). The
 * client sends { code, subtotal } and gets back the discount for
 * display; this is a preview only — checkout re-validates against
 * the server-computed subtotal and claims the usage slot there, so
 * a forged subtotal here can never change what is charged.
 */
export async function POST(req: NextRequest) {
  let body: { code?: unknown; subtotal?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const sessionUser = await getCurrentUser().catch(() => null);
  if (!sessionUser) {
    return NextResponse.json(
      { error: "ပရိုမိုကုဒ် အသုံးပြုရန် အရင် ဝင်ရောက်ပေးပါ။" },
      { status: 401 },
    );
  }

  const code =
    typeof body.code === "string" ? normalizePromoCode(body.code) : "";
  const subtotal = body.subtotal;
  if (
    !code ||
    typeof subtotal !== "number" ||
    !Number.isInteger(subtotal) ||
    subtotal < 0
  ) {
    return NextResponse.json({ error: PROMO_ERRORS.notFound }, { status: 400 });
  }

  const row = await findPromoByCode(code);
  const result = validatePromo(row, subtotal);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ code, discountAmount: result.discountAmount });
}
