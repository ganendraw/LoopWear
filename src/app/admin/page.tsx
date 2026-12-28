import { requireRole } from "@/lib/authorization";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await requireRole("ADMIN");
  return (
    <main className="page-shell">
      <section className="quiet-card">
        <span className="eyebrow">Admin Loopwear</span>
        <h1>Halo, {session.user.name}.</h1>
        <p>Ringkasan transaksi dan moderasi akan muncul di sini.</p>
      </section>
    </main>
  );
}
