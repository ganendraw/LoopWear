"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";

export function LogoutButton() {
  const router = useRouter();
  return (
    <Button
      className="eyebrow h-auto rounded-none p-0 text-inherit"
      onClick={async () => {
        await authClient.signOut();
        router.replace("/");
        router.refresh();
      }}
      variant="ghost"
      type="button"
    >
      Logout
    </Button>
  );
}
