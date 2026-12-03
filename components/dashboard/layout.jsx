import { notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions, canAccessDashboard } from "@/lib/auth";
import Dashboard from "@/components/Dashboard"; // sesuaikan path import index.jsx kamu

export const metadata = { robots: { index: false, follow: false } };

export default async function DashboardLayout({ children }) {
  const session = await getServerSession(authOptions);
  if (!canAccessDashboard(session?.user?.role)) notFound();

  return <Dashboard>{children}</Dashboard>;
}
