import Link from "next/link";
import { getActiveSession } from "@/lib/authorization";
import { LogoutButton } from "@/components/logout-button";

export async function SiteHeader() {
  const session = await getActiveSession();
  return (
    <header className="site-header">
      <Link className="wordmark" href="/" aria-label="Loopwear home">
        loop<span className="wordmark-accent">wear</span>
      </Link>
      <span className="header-label">From your closet to someone else’s next look.</span>
      {session ? (
        <nav aria-label="Menu akun" className="header-label" style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
          <Link href="/orders">Pesanan</Link>
          {session.user.roles.includes("OWNER") && <Link href="/owner">Dashboard pemilik</Link>}
          {session.user.roles.includes("ADMIN") && <Link href="/admin">Admin</Link>}
          <Link href="/profile">Profil</Link>
          <LogoutButton />
        </nav>
      ) : <Link className="eyebrow" href="/login">Login</Link>}
    </header>
  );
}
