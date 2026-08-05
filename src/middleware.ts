import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

// Cookie names NextAuth v5 uses (secure variant on https).
const COOKIE_NAMES = ["__Secure-authjs.session-token", "authjs.session-token"];

const PUBLIC_PATHS = ["/login", "/register"];

function getToken(req: NextRequest): string | undefined {
  for (const name of COOKIE_NAMES) {
    const value = req.cookies.get(name)?.value;
    if (value) return value;
  }
  return undefined;
}

async function hasValidSession(req: NextRequest): Promise<boolean> {
  const token = getToken(req);
  if (!token) return false;
  const secret = process.env.AUTH_SECRET;
  if (!secret) return false;
  try {
    await jwtVerify(token, new TextEncoder().encode(secret), {
      algorithms: ["HS256"],
    });
    return true;
  } catch {
    return false;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const authed = await hasValidSession(req);

  // Public API endpoints.
  if (pathname.startsWith("/api/auth") || pathname === "/api/register") {
    return NextResponse.next();
  }

  // Any other /api route requires a session.
  if (pathname.startsWith("/api")) {
    if (authed) return NextResponse.next();
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const isPublicPage = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  if (!authed && !isPublicPage) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (authed && isPublicPage) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/training/:path*",
    "/nutrition/:path*",
    "/recovery/:path*",
    "/body/:path*",
    "/lifestyle/:path*",
    "/coach/:path*",
    "/api/:path*",
  ],
};
