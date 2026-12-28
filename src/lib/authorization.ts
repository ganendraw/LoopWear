import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type AppRole = "RENTER" | "OWNER" | "ADMIN";

export async function getActiveSession() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, email: true, roles: true, status: true, emailVerified: true },
  });
  if (!user || user.status !== "ACTIVE") return null;
  return { ...session, user };
}

export async function requireRole(role: AppRole, redirectTo = "/login") {
  const session = await getActiveSession();
  if (!session) redirect(redirectTo);
  if (!session.user.roles.includes(role)) redirect("/unauthorized");
  return session;
}
