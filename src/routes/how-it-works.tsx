import { createFileRoute, Link } from "@tanstack/react-router";
import { UserPlus, FileText, Search, Heart } from "lucide-react";
import { SiteShell } from "@/components/SiteShell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/how-it-works")({
  head: () => ({
    meta: [
      { title: "How It Works — KalyanaSetu Matrimony" },
      {
        name: "description",
        content:
          "Four simple steps to find your life partner on KalyanaSetu — register, build your profile, search matches, connect with care.",
      },
      { property: "og:title", content: "How KalyanaSetu Works" },
      {
        property: "og:description",
        content: "Four simple steps to find your match on KalyanaSetu.",
      },
    ],
  }),
  component: HowItWorks,
});

const steps = [
  {
    icon: UserPlus,
    title: "Register free",
    body: "Create your account with email or Google in under a minute.",
  },
  {
    icon: FileText,
    title: "Build your bio-data",
    body: "Our 5-step wizard guides you through basic, family, education, lifestyle and partner preferences.",
  },
  {
    icon: Search,
    title: "Search &amp; filter",
    body: "Discover matches by community, language, location, profession and more — save filters you like.",
  },
  {
    icon: Heart,
    title: "Connect with care",
    body: "Privacy-first connections. You control exactly who sees your photos and contact info.",
  },
];

function HowItWorks() {
  return (
    <SiteShell>
      <section className="container mx-auto px-4 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="font-serif text-5xl font-semibold text-foreground md:text-6xl">
            How KalyanaSetu works
          </h1>
          <div className="gold-divider mx-auto my-6 w-32" />
          <p className="text-muted-foreground">
            A premium experience designed to feel calm, trustworthy and personal.
          </p>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <Card key={s.title} className="border-border/60 bg-card p-6 shadow-soft">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-brand text-primary-foreground">
                  <s.icon className="h-5 w-5" />
                </span>
                <span className="font-serif text-2xl font-semibold text-gold">
                  {String(i + 1).padStart(2, "0")}
                </span>
              </div>
              <h3
                className="mt-4 font-serif text-xl font-semibold text-foreground"
                dangerouslySetInnerHTML={{ __html: s.title }}
              />
              <p
                className="mt-2 text-sm text-muted-foreground"
                dangerouslySetInnerHTML={{ __html: s.body }}
              />
            </Card>
          ))}
        </div>

        <div className="mt-14 text-center">
          <Button
            asChild
            size="lg"
            className="bg-gradient-brand text-primary-foreground shadow-elegant"
          >
            <Link to="/auth" search={{ mode: "signup" }}>Get started — it's free</Link>
          </Button>
        </div>
      </section>
    </SiteShell>
  );
}
