import { useEffect, type ReactNode } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { pingPresence } from "@/lib/presence-helpers";

export function SiteShell({ children }: { children: ReactNode }) {
  // Heartbeat — updates last_active_at every 2 minutes while the user has the tab open.
  useEffect(() => {
    void pingPresence();
    const id = setInterval(() => void pingPresence(), 2 * 60 * 1000);
    const onVisibility = () => {
      if (document.visibilityState === "visible") void pingPresence();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
