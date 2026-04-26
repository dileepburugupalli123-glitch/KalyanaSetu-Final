import { Outlet, createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster, toast } from "sonner";
import { AuthProvider } from "@/lib/auth";
import { captureReferralFromUrl } from "@/lib/referral-helpers";
import { supabase } from "@/integrations/supabase/client";
import { pingPresence } from "@/lib/presence-helpers";

import appCss from "../styles.css?url";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-hero px-4">
      <div className="max-w-md text-center">
        <h1 className="font-serif text-7xl font-bold text-primary">404</h1>
        <h2 className="mt-4 font-serif text-2xl font-semibold text-foreground">
          Page not found
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md bg-gradient-brand px-5 py-2.5 text-sm font-medium text-primary-foreground shadow-elegant transition-opacity hover:opacity-95"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { name: "viewport", content: "width=device-width, initial-scale=1, maximum-scale=5" },
      { title: "KalyanaSetu — Connecting Hearts & Families | Premium Matrimony" },
      {
        name: "description",
        content:
          "Find your life partner with KalyanaSetu — a premium, multi-community matrimony platform with verified profiles, complete privacy and elegant matchmaking.",
      },
      { name: "theme-color", content: "#8B1A2B" },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "KalyanaSetu" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@KalyanaSetu" },
      { property: "og:title", content: "KalyanaSetu — Connecting Hearts & Families | Premium Matrimony" },
      { name: "twitter:title", content: "KalyanaSetu — Connecting Hearts & Families | Premium Matrimony" },
      { name: "description", content: "KalyanaSetu Connect is a matrimony platform for finding life partners." },
      { property: "og:description", content: "KalyanaSetu Connect is a matrimony platform for finding life partners." },
      { name: "twitter:description", content: "KalyanaSetu Connect is a matrimony platform for finding life partners." },
      { property: "og:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/4348af12-7cf4-46aa-b80e-bd57dd64a512/id-preview-65ed516f--5db3a603-8b37-4b3a-9e19-1f993b2e83a5.lovable.app-1776936305843.png" },
      { name: "twitter:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/4348af12-7cf4-46aa-b80e-bd57dd64a512/id-preview-65ed516f--5db3a603-8b37-4b3a-9e19-1f993b2e83a5.lovable.app-1776936305843.png" },
    ],
    links: [
      { rel: "icon", type: "image/jpeg", href: "/logo.jpeg" },
      { rel: "apple-touch-icon", href: "/logo.jpeg" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Inter:wght@400;500;600;700&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <link rel="stylesheet" href={appCss} suppressHydrationWarning={true} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 30_000, refetchOnWindowFocus: false },
        },
      })
  );

  const [userId, setUserId] = useState<string | null>(null);

  // Effect 1: Handle Authentication State changes and Referral capture
  useEffect(() => {
    captureReferralFromUrl();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user?.id ?? null);
    });

    // Check for existing session on mount
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUserId(session?.user?.id ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Effect 2: Manage Realtime Subscription Lifecycle
  useEffect(() => {
    if (!userId) return;

    let isMounted = true;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    const setup = async () => {
      // 1. Fetch profile ID for row-level filtering
      const { data: profile } = await supabase
        .from('profiles')
        .select('id')
        .eq('user_id', userId)
        .maybeSingle();

      if (!profile?.id || !isMounted) return;

      // 2. Perform Heartbeat update
      void pingPresence();

      // 3. Robust Cleanup: Remove any existing channel with this name before defining a new one.
      // This prevents "cannot add callbacks after subscribe" errors during re-renders or HMR.
      const existing = supabase.getChannels().find(c => c.topic === 'realtime:interest-notifications');
      if (existing) {
        await supabase.removeChannel(existing);
      }

      if (!isMounted) return;

      // 4. Define the channel
      channel = supabase.channel('interest-notifications');

      // 5. Attach ALL listeners BEFORE calling .subscribe()
      channel
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'profile_interests',
            filter: `receiver_profile_id=eq.${profile.id}`,
          },
          () => {
            toast.info("New Interest!", { description: "Someone just expressed interest in your profile." });
            queryClient.invalidateQueries({ queryKey: ["interests-received"] });
          }
        )
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'messages',
            filter: `receiver_id=eq.${profile.id}`,
          },
          (payload) => {
            toast.message("New Message", {
              description: payload.new.content as string,
              action: { label: "Reply", onClick: () => (window.location.href = "/me/inbox") },
            });
            queryClient.invalidateQueries({ queryKey: ["unread-messages-count"] });
          }
        );

      // 6. Finally, activate the subscription
      channel.subscribe();
    };

    setup();

    return () => {
      isMounted = false;
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [userId, queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Outlet />
        <Toaster richColors position="top-center" />
      </AuthProvider>
    </QueryClientProvider>
  );
}
