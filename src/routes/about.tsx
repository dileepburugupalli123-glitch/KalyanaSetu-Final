import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/SiteShell";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About KalyanaSetu — Our Story | Premium Indian Matrimony" },
      {
        name: "description",
        content:
          "KalyanaSetu is a premium multi-community matrimony platform built on trust, privacy and elegant matchmaking. Learn about our mission.",
      },
      { property: "og:title", content: "About KalyanaSetu" },
      {
        property: "og:description",
        content:
          "A premium multi-community matrimony platform built on trust and privacy.",
      },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <SiteShell>
      <section className="container mx-auto max-w-4xl px-4 py-20">
        <h1 className="font-serif text-5xl font-semibold text-foreground md:text-6xl">
          Connecting hearts &amp; families
        </h1>
        <div className="gold-divider my-6 w-32" />
        <p className="text-lg text-muted-foreground">
          KalyanaSetu was founded with a simple belief — finding a life partner
          should feel sacred, safe and deeply personal. We bring together the
          warmth of traditional matchmaking with the elegance and convenience of
          modern technology.
        </p>

        <div className="mt-12 grid gap-8 md:grid-cols-2">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-foreground">
              Our mission
            </h2>
            <p className="mt-3 text-muted-foreground">
              To help every individual and family find a meaningful match, with
              complete control over their privacy and the dignity they deserve.
            </p>
          </div>
          <div>
            <h2 className="font-serif text-2xl font-semibold text-foreground">
              Why KalyanaSetu
            </h2>
            <p className="mt-3 text-muted-foreground">
              Every profile is verified before going live. Photos and contact
              details are protected by granular privacy controls. The experience
              is premium, calm, and never overwhelming.
            </p>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
