import AuthCard from "@/components/shop/AuthCard";
import { getSafeNext } from "@/lib/utils";

/** ?next= is kept across the login/register toggle (see AuthCard). */
export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return <AuthCard mode="register" next={getSafeNext(next)} />;
}
