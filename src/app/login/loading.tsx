import { AuthLoading } from "@/components/shop/AuthLoading";

/**
 * Login loading state — the AuthCard taking shape. Without this file the
 * toggle from /register fell back to the root loading.tsx (the HOME
 * skeleton), which flashed before the login form on slow connections.
 */
export default function LoginLoading() {
  return <AuthLoading mode="login" />;
}
