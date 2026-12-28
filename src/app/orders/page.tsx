import { requireRole } from "@/lib/authorization";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const session = await requireRole("RENTER");
  return (
    <main className="page-shell">
      <section className="quiet-card">
        <span className="eyebrow">Pesanan</span>
        <h1>Halo, {session.user.name}.</h1>
        <p>Pesanan Anda akan muncul di sini.</p>
      </section>
    </main>
  );
}
