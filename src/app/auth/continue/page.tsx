import { redirect } from "next/navigation";
import { getActiveSession } from "@/lib/authorization";

export const dynamic = "force-dynamic";

export default async function ContinuePage() {
  const session = await getActiveSession();
  if (!session) redirect("/login");
  if (session.user.roles.includes("ADMIN")) redirect("/admin");
  if (session.user.roles.includes("OWNER")) redirect("/owner");
  redirect("/orders");
}
