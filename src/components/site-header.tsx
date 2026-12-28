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
      <span className="header-tagline">From your closet to someone else’s next look.</span>
      {session ? (
        <nav aria-label="Menu akun" className="header-menu">
          <Link href="/explore">Collection</Link>
          {session.user.roles.includes("OWNER") && <Link href="/owner">Dashboard pemilik</Link>}
          {session.user.roles.includes("OWNER") && <Link href="/owner/bookings">Permintaan</Link>}
          {session.user.roles.includes("OWNER") && <Link href="/owner/earnings">Pendapatan</Link>}
          {!session.user.roles.includes("OWNER") && !session.user.roles.includes("ADMIN") && <Link href="/owner/start">Jadi pemilik</Link>}
          {session.user.roles.includes("ADMIN") && <Link href="/admin">Admin</Link>}
          <Link href="/orders">Pesanan</Link>
          <LogoutButton />
        </nav>
      ) : (
        <nav aria-label="Menu utama" className="header-menu">
          <Link href="/explore">Collection</Link>
          <Link href="/#how-it-works">About</Link>
          <Link href="/login">Login</Link>
        </nav>
      )}
    </header>
  );
}
