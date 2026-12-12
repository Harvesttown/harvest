import type { Metadata } from "next";
import Image from "next/image";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

const NOTICES: Record<string, string> = {
  "not-admin":
    "This site is for Harvesttown admins. Roasters will log in from the Harvesttown app.",
  "invite-link":
    "That invite link has expired or was already used. Ask Harvesttown to send a new one.",
};

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <Image
            src="/logo.jpg"
            alt="Harvesttown Coffee"
            width={96}
            height={96}
            className="rounded-full"
            priority
          />
          <h1 className="mt-4 text-xl font-semibold">Harvesttown Admin</h1>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-6">
          <LoginForm
            notice={searchParams.then(({ error }) =>
              typeof error === "string" ? NOTICES[error] : undefined,
            )}
          />
        </div>
      </div>
    </main>
  );
}
