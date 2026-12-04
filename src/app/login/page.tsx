import AuthCard from "@/components/shop/AuthCard";
import { getSafeNext } from "@/lib/utils";

/** ?next= returns the user to the page they came from after sign-in
 * (e.g. a product page after tapping Add to cart as a guest). */
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return <AuthCard mode="login" next={getSafeNext(next)} />;
}
