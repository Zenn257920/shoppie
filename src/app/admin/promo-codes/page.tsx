import { redirect } from "next/navigation";
import { desc } from "drizzle-orm";
import { requireAdmin } from "@/lib/require-admin";
import { db } from "@/db";
import { promoCodes } from "@/db/schema";
import { PromoCodesAdmin } from "@/components/admin/PromoCodesAdmin";

export const dynamic = "force-dynamic";

/**
 * Admin promo codes (batch 2): create form on top, then the list with
 * activate/deactivate and delete (never-used codes only). The admin
 * layout lets staff in for Orders only, so this page redirects
 * staff there; the API routes check again server-side. Rows are serialised (dates → ISO strings)
 * for the client component, which refreshes this page after changes.
 */
export default async function AdminPromoCodesPage() {
  // Staff may only use Orders (2026-12-19) — send them there. The
  // layout already ensured admin-or-staff, so non-admin = staff.
  if (!(await requireAdmin())) redirect("/admin/orders");
  const rows = await db
    .select()
    .from(promoCodes)
    .orderBy(desc(promoCodes.createdAt));
  return (
    <div>
      <h1 className="mb-4 font-display text-2xl font-extrabold tracking-[-0.02em]">
        Promo codes
      </h1>
      <PromoCodesAdmin
        codes={rows.map((row) => ({
          id: row.id,
          code: row.code,
          discountType: row.discountType,
          discountValue: row.discountValue,
          minOrderAmount: row.minOrderAmount,
          active: row.active,
          expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
          usageLimit: row.usageLimit,
          usedCount: row.usedCount,
          createdAt: row.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
