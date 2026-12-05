import { ResetPasswordForm } from "@/components/shop/ResetPasswordForm";

/**
 * /reset-password — where Better Auth's reset link lands
 * (?token=… or ?error=INVALID_TOKEN). The token is read from the
 * URL here (server) and handed to the form — no useSearchParams, so
 * no Suspense boundary is needed.
 */
export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string }>;
}) {
  const { token, error } = await searchParams;
  return (
    <div className="mx-auto w-full max-w-[420px] rounded-[30px] bg-white p-6 shadow-[0_20px_60px_rgba(23,20,15,0.15)] sm:p-8">
      <ResetPasswordForm
        token={token ?? null}
        invalidLink={error === "INVALID_TOKEN"}
      />
    </div>
  );
}
