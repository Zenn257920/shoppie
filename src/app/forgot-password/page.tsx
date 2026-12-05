import { ForgotPasswordForm } from "@/components/shop/ForgotPasswordForm";

/** /forgot-password — the reset-link request form. */
export default function ForgotPasswordPage() {
  return (
    <div className="mx-auto w-full max-w-[420px] rounded-[30px] bg-white p-6 shadow-[0_20px_60px_rgba(23,20,15,0.15)] sm:p-8">
      <ForgotPasswordForm />
    </div>
  );
}
