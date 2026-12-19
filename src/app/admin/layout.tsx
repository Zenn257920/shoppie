import { redirect } from "next/navigation";
import { requireAdminOrStaff } from "@/lib/require-admin";
import { AdminNav } from "@/components/admin/AdminNav";

/**
 * Admin section shell (DESIGN.md §13): a real admin layout — sidebar
 * on desktop, horizontal pill bar on mobile. Admins get everything;
 * staff (is_staff, 2026-12-19) get in for Orders only — their nav
 * shows just Orders, the other admin pages redirect them there, and
 * every admin API checks the role server-side.
 */
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdminOrStaff();
  if (!admin) redirect("/login");
  const isAdmin = admin.is_admin;
  const heading = isAdmin ? "Admin" : "Staff";
  return (
    <div className="md:flex md:gap-8 md:items-start">
      <aside className="mb-6 hidden w-56 shrink-0 rounded-[20px] border border-ink/10 bg-white p-4 md:sticky md:top-24 md:block">
        <p className="mb-3 px-3 font-display text-lg font-extrabold tracking-[-0.02em]">
          {heading}
        </p>
        <AdminNav orientation="vertical" isAdmin={isAdmin} />
      </aside>
      <div className="min-w-0 flex-1">
        <div className="mb-6 md:hidden">
          <p className="mb-2 font-display text-lg font-extrabold tracking-[-0.02em]">
            {heading}
          </p>
          <AdminNav orientation="horizontal" isAdmin={isAdmin} />
        </div>
        {children}
      </div>
    </div>
  );
}
