import { getServerSession } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
// Role yang boleh masuk dashboard (huruf kecil semua)
export const DASHBOARD_ROLES = ["admin"]; // tambah "marketing", dst. kalau perlu

export const authOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        usernameOrEmail: { label: "Email atau Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.usernameOrEmail || !credentials?.password) {
          throw new Error("Email/Username dan Password wajib diisi");
        }

        const user = await prisma.users.findFirst({
          where: {
            OR: [
              { email: credentials.usernameOrEmail },
              { username: credentials.usernameOrEmail },
            ],
          },
          include: { role: true },
        });
        console.log("user", user.role);
        const valid =
          user && (await bcrypt.compare(credentials.password, user.password));
        if (!valid) throw new Error("Email/Username atau Password salah");

        return {
          id: user.id.toString(),
          name: user.name,
          email: user.email,
          username: user.username,
          role: user.role.name.toLowerCase(),
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.username = user.username;
        token.role = user.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id;
        session.user.username = token.username;
        session.user.role = token.role;
      }
      return session;
    },
  },
  session: { strategy: "jwt", maxAge: 24 * 60 * 60 },
  pages: { signIn: "/login" },
  secret: process.env.NEXTAUTH_SECRET,
};

export async function requireDashboardAccess() {
  const session = await getServerSession(authOptions);
  return canAccessDashboard(session?.user?.role) ? session : null;
}

export const canAccessDashboard = (role) => DASHBOARD_ROLES.includes(role);
