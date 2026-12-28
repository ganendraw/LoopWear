import { requireRole } from "@/lib/authorization";

export const dynamic = "force-dynamic";

export default async function OwnerPage() {
  const session = await requireRole("OWNER");
  return (
    <main className="page-shell">
      <section className="quiet-card">
        <span className="eyebrow">Dashboard pemilik</span>
        <h1>Halo, {session.user.name}.</h1>
        <p>Ringkasan pakaian dan aktivitas pemilik akan muncul di sini.</p>
      </section>
    </main>
  );
}
