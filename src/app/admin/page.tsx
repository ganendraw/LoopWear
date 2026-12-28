import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/authorization";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await requireRole("ADMIN");
  const [pendingItems, publishedItems, ownerCount] = await Promise.all([
    prisma.item.count({ where: { status: "PENDING_REVIEW" } }),
    prisma.item.count({ where: { status: "PUBLISHED" } }),
    prisma.user.count({ where: { roles: { has: "OWNER" }, status: "ACTIVE" } }),
  ]);
  return (
    <main className="page-shell admin-dashboard"><SiteHeader />
      <section className="owner-page-heading"><div><span className="eyebrow">Admin Loopwear</span><h1>Halo, {session.user.name}<span>.</span></h1><p>Tinjau listing baru sebelum tampil di katalog publik.</p></div><Link href="/admin/items"><Button size="lg">Buka moderasi <span aria-hidden="true">↗</span></Button></Link></section>
      <section className="admin-stats"><div><span className="eyebrow">Menunggu tinjauan</span><strong>{pendingItems}</strong><Link href="/admin/items">Lihat antrean ↗</Link></div><div><span className="eyebrow">Tayang di katalog</span><strong>{publishedItems}</strong><Link href="/explore">Buka katalog ↗</Link></div><div><span className="eyebrow">Pemilik aktif</span><strong>{ownerCount}</strong><span>akun dengan peran pemilik</span></div></section><div className="owner-booking-actions"><Link className="button button-outline" href="/admin/bookings">Penyelesaian & sengketa ↗</Link><Link className="button button-outline" href="/admin/payouts">Refund & payout ↗</Link></div>
    </main>
  );
}
