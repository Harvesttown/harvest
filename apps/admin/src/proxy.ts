import type { Database } from "@harvesttown/db";
import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

// Runs before every page. Keeps the login session fresh and keeps everyone
// except admins out. Pages and actions check again with requireAdmin().

// Reachable without being an admin: logging in, and the invite link flow
// (an invited roaster sets their password here).
const PUBLIC_PATHS = ["/login", "/auth/confirm", "/set-password"];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet, headers) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
          for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
        },
      },
    },
  );

  // Verifies the session (and refreshes it if needed).
  const { data } = await supabase.auth.getClaims();
  const loggedIn = Boolean(data?.claims);

  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC_PATHS.some((p) => path === p || path.startsWith(`${p}/`));

  if (isPublic) return response;
  if (!loggedIn) return redirectTo(request, response, "/login");

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) {
    // A roaster's login: end the session here, it's only for the roaster app.
    await supabase.auth.signOut();
    return redirectTo(request, response, "/login", { error: "not-admin" });
  }

  return response;
}

/** Redirect while keeping any session cookies the response already set. */
function redirectTo(
  request: NextRequest,
  from: NextResponse,
  pathname: string,
  params: Record<string, string> = {},
) {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = new URLSearchParams(params).toString();
  const redirect = NextResponse.redirect(url);
  for (const cookie of from.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}

export const config = {
  // Everything except Next.js internals and static images.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
