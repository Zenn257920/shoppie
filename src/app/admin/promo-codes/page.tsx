import { desc } from "drizzle-orm";
import { db } from "@/db";
import { promoCodes } from "@/db/schema";
import { PromoCodesAdmin } from "@/components/admin/PromoCodesAdmin";

export const dynamic = "force-dynamic";

/**
 * Admin promo codes (batch 2): create form on top, then the list with
 * activate/deactivate and delete (never-used codes only). The admin
 * layout already gates this section to is_admin users; the API routes
 * check again server-side. Rows are serialised (dates → ISO strings)
 * for the client component, which refreshes this page after changes.
 */
export default async function AdminPromoCodesPage() {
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
