import { NextResponse, type NextRequest } from "next/server";

// Judge access is handled in the browser with a per-browser PIN.
// Supabase anonymous sessions continue to protect each judge's database rows with RLS.
export function middleware(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/login")) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
