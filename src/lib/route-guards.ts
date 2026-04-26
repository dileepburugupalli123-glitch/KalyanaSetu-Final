import { redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

/**
 * Client-side route guard that runs in `beforeLoad` BEFORE any component
 * renders, eliminating the flash of protected UI for unauthenticated users.
 *
 * Server-rendered first paint cannot know the session (it lives in
 * localStorage), so on the server we simply allow the route through —
 * RLS protects all data, and the client guard fires on hydration before
 * the component mounts.
 */
export async function requireAuth(redirectTo: string) {
  if (typeof window === "undefined") return;
  const { data } = await supabase.auth.getSession();
  if (!data.session) {
    throw redirect({
      to: "/auth",
      search: { mode: "signin", redirect: redirectTo },
    });
  }
}

/**
 * Client-side admin guard. Requires authentication AND `admin` role in
 * `user_roles`. Non-admin signed-in users are bounced to /dashboard.
 */
export async function requireAdmin(redirectTo: string) {
  if (typeof window === "undefined") return;
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) {
    throw redirect({
      to: "/auth",
      search: { mode: "signin", redirect: redirectTo },
    });
  }
  const { data: roleRow } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", sessionData.session.user.id)
    .eq("role", "admin")
    .maybeSingle();
  if (!roleRow) {
    throw redirect({ to: "/dashboard" });
  }
}
