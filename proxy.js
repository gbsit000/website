// proxy.js
import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

const ALLOWED = ["admin"]; // samakan dengan DASHBOARD_ROLES

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://triplerichproduction.co.id";

// Origin yang dianggap "domain sendiri"
const ALLOWED_ORIGINS = new Set([
  new URL(SITE_URL).origin,
  // tambahkan versi www kalau situs bisa dibuka lewat www:
  // "https://www.triplerichproduction.co.id",
]);

function isSameOrigin(req) {
  const origin = req.headers.get("origin");
  if (origin) {
    return ALLOWED_ORIGINS.has(origin) || origin === req.nextUrl.origin;
  }

  // Tanpa header Origin: andalkan Sec-Fetch-Site dari browser
  const site = req.headers.get("sec-fetch-site");
  return !site || site === "same-origin" || site === "none";
}

export async function proxy(req) {
  const { pathname } = req.nextUrl;

  // ===== API =====
  if (pathname.startsWith("/api/")) {
    // Method pengubah data (POST/PUT/PATCH/DELETE) harus berasal dari domain sendiri
    if (req.method !== "GET" && req.method !== "HEAD" && !isSameOrigin(req)) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    // Pengecekan admin tetap dilakukan di tiap handler (requireDashboardAccess)
    return NextResponse.next();
  }

  // ===== DASHBOARD =====
  const token = await getToken({
    req,
    secret: process.env.NEXTAUTH_SECRET,
  });

  if (token && ALLOWED.includes(token.role)) return NextResponse.next();

  // Bukan admin / belum login: tampil 404, URL tetap /dashboard
  return NextResponse.rewrite(new URL("/halaman-tidak-ada", req.url));
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/api/((?!auth/).*)", // semua /api kecuali /api/auth/* (NextAuth)
  ],
};
