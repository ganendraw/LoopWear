import { SiteHeader } from "@/components/site-header";
import { requireRole } from "@/lib/authorization";
import { formatDateTimeJakarta } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export default async function AdminAuditPage() {
  await requireRole("ADMIN");
  const rows = await prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  const users = await prisma.user.findMany({ where: { id: { in: [...new Set(rows.map((row) => row.actorId).filter((id) => id !== "system"))] } }, select: { id: true, name: true, email: true } });
  const byId = new Map(users.map((user) => [user.id, user]));
  return <main className="page-shell owner-dashboard"><SiteHeader /><section className="owner-page-heading"><div><span className="eyebrow">Admin · Audit</span><h1>Riwayat perubahan<span>.</span></h1><p>200 tindakan terbaru, termasuk aktor dan data perubahan yang dicatat.</p></div></section>{rows.length ? <div className="owner-booking-list">{rows.map((row) => <article className="owner-booking-card" key={row.id}><span className="eyebrow">{formatDateTimeJakarta(row.createdAt)} · {row.actorId === "system" ? "Sistem" : byId.get(row.actorId)?.name ?? "Akun"}</span><h2>{row.action}</h2><p>{row.entity} · {row.entityId}</p><pre className="audit-diff">{JSON.stringify(row.diff, null, 2)}</pre></article>)}</div> : <div className="empty-results"><h2>Belum ada tindakan tercatat.</h2></div>}</main>;
}
