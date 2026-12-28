"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function LogoutButton() {
  const router = useRouter();
  return (
    <button
      className="eyebrow"
      onClick={async () => {
        await authClient.signOut();
        router.replace("/");
        router.refresh();
      }}
      style={{ border: 0, background: "transparent", cursor: "pointer", padding: 0 }}
      type="button"
    >
      Logout
    </button>
  );
}
