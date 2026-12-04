import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/require-admin";
import { AdminNav } from "@/components/admin/AdminNav";

/**
 * Admin section shell (DESIGN.md §13): a real admin layout — sidebar
 * on desktop, horizontal pill bar on mobile. Only users with
 * is_admin=true get in.
 */
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdmin();
  if (!admin) redirect("/login");
  return (
    <div className="md:flex md:gap-8 md:items-start">
      <aside className="mb-6 hidden w-56 shrink-0 rounded-[20px] border border-ink/10 bg-white p-4 md:sticky md:top-24 md:block">
        <p className="mb-3 px-3 font-display text-lg font-extrabold tracking-[-0.02em]">
          Admin
        </p>
        <AdminNav orientation="vertical" />
      </aside>
      <div className="min-w-0 flex-1">
        <div className="mb-6 md:hidden">
          <p className="mb-2 font-display text-lg font-extrabold tracking-[-0.02em]">
            Admin
          </p>
          <AdminNav orientation="horizontal" />
        </div>
        {children}
      </div>
    </div>
  );
}
