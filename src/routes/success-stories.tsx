import { createFileRoute } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { SiteShell } from "@/components/SiteShell";
import { Card } from "@/components/ui/card";

export const Route = createFileRoute("/success-stories")({
  head: () => ({
    meta: [
      { title: "Success Stories — Couples on KalyanaSetu Matrimony" },
      {
        name: "description",
        content:
          "Real couples who found love and lifelong partnership through KalyanaSetu. Read their stories.",
      },
      { property: "og:title", content: "KalyanaSetu Success Stories" },
      {
        property: "og:description",
        content: "Real couples who found their life partner on KalyanaSetu.",
      },
    ],
  }),
  component: SuccessStories,
});

function SuccessStories() {
  return (
    <SiteShell>
      <section className="container mx-auto px-4 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="font-serif text-5xl font-semibold text-foreground md:text-6xl">
            Success stories
          </h1>
          <div className="gold-divider mx-auto my-6 w-32" />
          <p className="text-muted-foreground">
            Every match is a beginning. We'll share real stories from couples who
            met on KalyanaSetu, soon.
          </p>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card
              key={i}
              className="flex flex-col items-center border-border/60 bg-card p-8 text-center shadow-soft"
            >
              <Heart className="h-10 w-10 text-primary" />
              <h3 className="mt-4 font-serif text-xl font-semibold text-foreground">
                Coming soon
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                The first stories from KalyanaSetu families will appear here.
              </p>
            </Card>
          ))}
        </div>
      </section>
    </SiteShell>
  );
}
