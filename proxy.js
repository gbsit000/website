import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

const ALLOWED = ["admin"]; // samakan dengan DASHBOARD_ROLES

export async function proxy(req) {
  const token = await getToken({
    req,
    secret: process.env.NEXTAUTH_SECRET,
  });

  if (token && ALLOWED.includes(token.role)) return NextResponse.next();

  // Bukan admin / belum login: tampil 404, URL tetap /dashboard
  return NextResponse.rewrite(new URL("/halaman-tidak-ada", req.url));
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
