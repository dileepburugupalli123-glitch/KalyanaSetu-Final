import { createFileRoute } from "@tanstack/react-router";
import { Mail, Phone, MapPin } from "lucide-react";
import { SiteShell } from "@/components/SiteShell";
import { Card } from "@/components/ui/card";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact KalyanaSetu — We're here to help" },
      {
        name: "description",
        content:
          "Get in touch with the KalyanaSetu team for support, partnerships, or feedback.",
      },
      { property: "og:title", content: "Contact KalyanaSetu" },
      { property: "og:description", content: "Get in touch with our team." },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  return (
    <SiteShell>
      <section className="container mx-auto max-w-4xl px-4 py-20">
        <h1 className="font-serif text-5xl font-semibold text-foreground md:text-6xl">
          We're here to help
        </h1>
        <div className="gold-divider my-6 w-32" />
        <p className="text-lg text-muted-foreground">
          Have a question, suggestion, or want to share your success story? Our
          team would love to hear from you.
        </p>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          <Card className="border-border/60 bg-card p-6 shadow-soft">
            <Mail className="h-6 w-6 text-gold" />
            <h3 className="mt-3 font-serif text-lg font-semibold">Email</h3>
            <p className="mt-1 text-sm text-muted-foreground">support@kalyanasetu.com</p>
          </Card>
          <Card className="border-border/60 bg-card p-6 shadow-soft">
            <Phone className="h-6 w-6 text-gold" />
            <h3 className="mt-3 font-serif text-lg font-semibold">Phone</h3>
            <p className="mt-1 text-sm text-muted-foreground">+91 00000 00000</p>
          </Card>
          <Card className="border-border/60 bg-card p-6 shadow-soft">
            <MapPin className="h-6 w-6 text-gold" />
            <h3 className="mt-3 font-serif text-lg font-semibold">Address</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              India
              <br />
              <span className="text-xs">Office details coming soon</span>
            </p>
          </Card>
        </div>
      </section>
    </SiteShell>
  );
}
