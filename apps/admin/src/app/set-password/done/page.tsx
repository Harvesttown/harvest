import type { Metadata } from "next";

export const metadata: Metadata = { title: "Password saved" };

// Optional: where roasters open the app (the staging or live web address).
const roasterAppUrl = process.env.NEXT_PUBLIC_ROASTER_APP_URL;

export default function PasswordSavedPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm text-center">
        <h1 className="mb-2 text-xl font-semibold">Your password is saved</h1>
        <p className="text-sm text-muted">
          You can now log in to the Harvesttown app with your email and this password.
        </p>
        {roasterAppUrl ? (
          <p className="mt-4 text-sm">
            <a href={roasterAppUrl} className="font-medium hover:underline">
              Open the Harvesttown app
            </a>
          </p>
        ) : null}
      </div>
    </main>
  );
}
