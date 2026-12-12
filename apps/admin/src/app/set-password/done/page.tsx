import type { Metadata } from "next";

export const metadata: Metadata = { title: "Password saved" };

export default function PasswordSavedPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm text-center">
        <h1 className="mb-2 text-xl font-semibold">Your password is saved</h1>
        <p className="text-sm text-muted">
          You can now log in to the Harvesttown app with your email and this password.
        </p>
      </div>
    </main>
  );
}
