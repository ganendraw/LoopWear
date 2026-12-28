import { redirect } from "next/navigation";
import { activateOwnerAccountAction } from "@/app/actions/items";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { getActiveSession } from "@/lib/authorization";

export const dynamic = "force-dynamic";

export default async function OwnerStartPage() {
  const session = await getActiveSession();
  if (!session) redirect("/register?callbackURL=%2Fowner%2Fstart");
  if (session.user.roles.includes("OWNER")) redirect("/owner");
  return (
    <main className="page-shell"><SiteHeader /><section className="owner-start-card"><span className="eyebrow">Untuk pemilik lemari</span><h1>Teruskan cerita pakaianmu<span>.</span></h1>{session.user.emailVerified ? <><p>Aktifkan ruang pemilik untuk menambahkan pakaian dan mengatur tanggal sewanya.</p><form action={activateOwnerAccountAction}><Button size="lg" type="submit">Aktifkan ruang pemilik ↗</Button></form></> : <><p>Verifikasi email akunmu sebelum membuka ruang pemilik.</p><Button asChild size="lg"><a href="/verify-email">Buka verifikasi email ↗</a></Button></>}</section></main>
  );
}
