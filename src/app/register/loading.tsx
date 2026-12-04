import { AuthLoading } from "@/components/shop/AuthLoading";

/**
 * Register loading state — the AuthCard taking shape. Without this file
 * the toggle from /login fell back to the root loading.tsx (the HOME
 * skeleton), which flashed before the registration form on slow
 * connections.
 */
export default function RegisterLoading() {
  return <AuthLoading mode="register" />;
}
