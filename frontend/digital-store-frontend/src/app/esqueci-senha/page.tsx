import { Suspense } from "react";
import { AuthForm } from "@/features/auth/components/auth-form";

export default function ForgotPasswordPage() {
  return (
    <div className="px-4 py-10 sm:py-16">
      <Suspense fallback={<div className="mx-auto h-96 max-w-md animate-pulse rounded-2xl bg-white" />}>
        <AuthForm mode="forgot" />
      </Suspense>
    </div>
  );
}
