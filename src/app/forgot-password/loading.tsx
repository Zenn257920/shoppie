import { CardFormLoading } from "@/components/shop/AuthLoading";

/**
 * Forgot-password loading state — the 420px form card taking shape.
 * Without this file, navigation to /forgot-password fell back to the
 * root loading.tsx (the HOME skeleton) while the page resolved.
 */
export default function ForgotPasswordLoading() {
  return <CardFormLoading fields={1} label="Loading forgot password form" />;
}
