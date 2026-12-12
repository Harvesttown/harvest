import type { Metadata } from "next";
import { SetPasswordForm } from "./set-password-form";

export const metadata: Metadata = { title: "Choose your password" };

export default function SetPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <h1 className="mb-2 text-xl font-semibold">Welcome to Harvesttown</h1>
        <p className="mb-6 text-sm text-muted">Choose a password for your account.</p>
        <div className="rounded-2xl border border-line bg-surface p-6">
          <SetPasswordForm />
        </div>
      </div>
    </main>
  );
}
