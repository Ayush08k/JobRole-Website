import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Skip auth session refresh if Supabase isn't configured yet
  if (
    !url ||
    !key ||
    !url.startsWith("http") ||
    url.includes("your-project-ref")
  ) {
    return supabaseResponse;
  }

  let user = null;
  try {
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    });

    const { data } = await supabase.auth.getUser();
    user = data.user;
  } catch {
    // Never return a 5xx error on public pages if Supabase is unreachable
    return supabaseResponse;
  }

  const pathname = request.nextUrl.pathname;
  const isAuthPage =
    pathname === "/seeker/login" ||
    pathname === "/seeker/register" ||
    pathname === "/seeker/forgot-password" ||
    pathname === "/recruiter/login" ||
    pathname === "/recruiter/register" ||
    pathname === "/recruiter/forgot-password";
  const isProtected =
    !isAuthPage &&
    (pathname.startsWith("/seeker") ||
      pathname.startsWith("/recruiter") ||
      pathname.startsWith("/admin"));

  if (isProtected && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = pathname.startsWith("/admin")
      ? "/login"
      : pathname.startsWith("/recruiter")
      ? "/recruiter/login"
      : "/seeker/login";
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
