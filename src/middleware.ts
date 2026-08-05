import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

const PUBLIC_PATHS = ["/login", "/register"];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const token = await getToken({
    req,
    secret: process.env.AUTH_SECRET,
    // Production (HTTPS) sets __Secure-authjs.session-token; localhost (HTTP)
    // sets authjs.session-token. getToken defaults to the insecure name, so
    // pin it to the actual protocol.
    secureCookie: req.nextUrl.protocol === "https:",
  });

  // Public API endpoints.
  if (pathname.startsWith("/api/auth") || pathname === "/api/register") {
    return NextResponse.next();
  }

  // Any other /api route requires a session.
  if (pathname.startsWith("/api")) {
    if (token) return NextResponse.next();
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const isPublicPage = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  if (!token && !isPublicPage) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (token && isPublicPage) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/today/:path*",
    "/training/:path*",
    "/nutrition/:path*",
    "/recovery/:path*",
    "/body/:path*",
    "/lifestyle/:path*",
    "/coach/:path*",
    "/settings/:path*",
    "/api/:path*",
  ],
};
