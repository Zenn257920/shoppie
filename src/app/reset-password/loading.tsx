import { CardFormLoading } from "@/components/shop/AuthLoading";

/**
 * Reset-password loading state — the 420px form card taking shape.
 * Without this file, navigation to /reset-password fell back to the
 * root loading.tsx (the HOME skeleton) while the page resolved.
 */
export default function ResetPasswordLoading() {
  return <CardFormLoading fields={2} label="Loading reset password form" />;
}
