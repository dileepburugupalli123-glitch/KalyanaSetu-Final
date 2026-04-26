import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Heart, ShieldCheck, Sparkles, Users, Search, UserCheck } from "lucide-react";
import { SiteShell } from "@/components/SiteShell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import logoSrc from "@/assets/logo.jpeg";

export const Route = createFileRoute("/")({
  beforeLoad: async () => {
    if (typeof window === "undefined") return;
    const { data } = await supabase.auth.getSession();
    if (data.session) {
      throw redirect({ to: "/dashboard" });
    }
  },
  head: () => ({
    meta: [
      { title: "KalyanaSetu — Find your life partner | Premium Indian Matrimony" },
      {
        name: "description",
        content:
          "Join KalyanaSetu, a premium multi-community matrimony platform. Verified profiles, complete privacy, and elegant matchmaking. Register free.",
      },
      { property: "og:title", content: "KalyanaSetu — Find your life partner" },
      {
        property: "og:description",
        content:
          "Premium multi-community matrimony with verified profiles and complete privacy.",
      },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  return (
    <SiteShell>
      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-hero">
        <div className="container mx-auto grid gap-12 px-4 py-20 lg:grid-cols-2 lg:py-28">
          <div className="flex flex-col justify-center">
            <span className="mb-4 inline-flex w-fit items-center gap-2 rounded-full border border-gold/40 bg-card/60 px-3 py-1 text-xs uppercase tracking-[0.2em] text-gold">
              <Sparkles className="h-3 w-3" /> Trusted Matrimony
            </span>
            <h1 className="font-serif text-5xl font-semibold leading-tight text-foreground md:text-6xl lg:text-7xl">
              Find the one your{" "}
              <span className="bg-gradient-brand bg-clip-text text-transparent">
                heart belongs to
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-muted-foreground">
              KalyanaSetu connects hearts and families across communities — with
              verified profiles, complete privacy, and a thoughtfully crafted
              matchmaking experience.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button
                asChild
                size="lg"
                className="bg-gradient-brand text-primary-foreground shadow-elegant hover:opacity-95"
              >
                <Link to="/auth" search={{ mode: "signup" }}>
                  Register Free
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="border-gold/50">
                <Link to="/how-it-works">How it works</Link>
              </Button>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-6 text-sm text-muted-foreground">
              <span className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-gold" /> Verified profiles
              </span>
              <span className="flex items-center gap-2">
                <Heart className="h-4 w-4 text-primary" /> All communities welcome
              </span>
              <span className="flex items-center gap-2">
                <Users className="h-4 w-4 text-gold" /> Family-first
              </span>
            </div>
          </div>

          <div className="relative flex items-center justify-center">
            <div className="absolute inset-0 -z-10 rounded-full bg-gradient-gold opacity-20 blur-3xl" />
            <div className="rounded-3xl bg-card p-10 shadow-elegant">
              <img
                src={logoSrc}
                alt="KalyanaSetu — Connecting Hearts & Families"
                className="h-72 w-72 object-contain md:h-96 md:w-96"
              />
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="container mx-auto px-4 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-serif text-4xl font-semibold text-foreground md:text-5xl">
            A premium matrimony experience
          </h2>
          <div className="gold-divider mx-auto my-6 w-32" />
          <p className="text-muted-foreground">
            Built for families seeking trust, privacy, and meaningful connections.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {[
            {
              icon: UserCheck,
              title: "1. Create your profile",
              body:
                "A guided 5-step bio-data wizard captures the details that matter — religion, family, education and more.",
            },
            {
              icon: Search,
              title: "2. Discover matches",
              body:
                "Search with rich filters across community, language, profession, and location — bookmark your favourite filters.",
            },
            {
              icon: Heart,
              title: "3. Connect with care",
              body:
                "Privacy controls let you decide who sees your photos and details. No surprises, only meaningful matches.",
            },
          ].map((step) => (
            <Card key={step.title} className="border-border/60 bg-card p-8 shadow-soft">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-brand text-primary-foreground">
                <step.icon className="h-6 w-6" />
              </div>
              <h3 className="font-serif text-xl font-semibold text-foreground">
                {step.title}
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">{step.body}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* TRUST */}
      <section className="bg-card py-20">
        <div className="container mx-auto grid gap-10 px-4 md:grid-cols-2 md:items-center">
          <div>
            <h2 className="font-serif text-4xl font-semibold text-foreground">
              Trust is our foundation
            </h2>
            <div className="gold-divider my-5 w-24" />
            <p className="text-muted-foreground">
              Every profile is reviewed before going live. You control exactly who
              can see your photos — public, members only, or only after expressing
              interest. Contact details stay hidden until you're ready.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-4 text-sm">
              {[
                "Manual profile review",
                "Granular privacy controls",
                "Hidden contact details",
                "Members-only photos",
                "Report &amp; block",
                "Delete anytime",
              ].map((f) => (
                <div key={f} className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                  <span dangerouslySetInnerHTML={{ __html: f }} />
                </div>
              ))}
            </div>
          </div>

          <Card className="border-gold/30 bg-gradient-hero p-10 shadow-gold">
            <Sparkles className="h-10 w-10 text-gold" />
            <h3 className="mt-4 font-serif text-2xl font-semibold text-foreground">
              Begin your journey
            </h3>
            <p className="mt-3 text-muted-foreground">
              Registration is free. Build your profile in five simple steps and
              start discovering matches today.
            </p>
            <Button
              asChild
              size="lg"
              className="mt-6 bg-gradient-brand text-primary-foreground shadow-elegant"
            >
              <Link to="/auth" search={{ mode: "signup" }}>
                Create your profile
              </Link>
            </Button>
          </Card>
        </div>
      </section>
    </SiteShell>
  );
}
