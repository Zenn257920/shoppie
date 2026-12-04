import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/require-admin";
import { AdminNav } from "@/components/admin/AdminNav";

/** Admin section: only users with is_admin=true get in. */
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdmin();
  if (!admin) redirect("/login");
  return (
    <div>
      <AdminNav />
      {children}
    </div>
  );
}
