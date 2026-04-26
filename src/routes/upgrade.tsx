import { useState, useTransition } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Crown, Check, ArrowLeft, Sparkles, ShieldCheck, Star } from "lucide-react";
import { SiteShell } from "@/components/SiteShell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/upgrade")({
  head: () => ({
    meta: [
      { title: "Subscription — KalyanaSetu Premium" },
      {
        name: "description",
        content:
          "KalyanaSetu Premium membership plans. Unlock contact details, horoscopes, unlimited messaging and direct calls.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SubscriptionPage,
});

const PERKS = [
  "Valid for 3 months (or longer)",
  "View unlimited mobile numbers of mutual matches",
  "Send unlimited messages",
  "Unlimited horoscope views (DOB, TOB, Star, Raasi)",
  "View verified profiles with photos",
  "Priority placement in daily recommendations",
];

type Plan = {
  id: "gold" | "prime-gold" | "till-marry";
  name: string;
  duration: string;
  saveLabel: string;
  price: number;
  oldPrice: number;
  bestSeller?: boolean;
};

const PLANS: Plan[] = [
  { id: "gold", name: "Gold", duration: "3 Months", saveLabel: "Save 7%", price: 5100, oldPrice: 5500 },
  { id: "prime-gold", name: "Prime Gold", duration: "3 Months", saveLabel: "Save 19%", price: 6400, oldPrice: 7900, bestSeller: true },
  { id: "till-marry", name: "Prime Till U Marry", duration: "Until you marry", saveLabel: "Save 54%", price: 10900, oldPrice: 23700 },
];

function fmtINR(n: number) {
  return `₹${n.toLocaleString("en-IN")}`;
}

function SubscriptionPage() {
  const [selected, setSelected] = useState<Plan["id"]>("prime-gold");
  const [isPending, startTransition] = useTransition();
  const plan = PLANS.find((p) => p.id === selected)!;

  function handlePay() {
    startTransition(async () => {
      // This is where you will call your Supabase Edge Function:
      // const { data, error } = await supabase.functions.invoke('create-checkout', { body: { planId: selected } });
      // if (data?.url) window.location.href = data.url;
      
      toast.info("Redirecting to payment gateway...", {
        description: "Payments integration is in test mode. Redirecting to manual confirmation.",
        duration: 3000,
      });
      
      // Simulate a delay for the API call
      await new Promise(r => setTimeout(r, 1500));
      window.location.href = "/contact";
    });
  }

  return (
    <SiteShell>
      <section className="container mx-auto max-w-5xl px-4 py-8">
        <Link to="/dashboard" className="inline-flex items-center text-sm text-muted-foreground hover:text-primary">
          <ArrowLeft className="mr-1 h-4 w-4" /> Back to dashboard
        </Link>

        {/* Special offer banner */}
        <div className="mt-4 overflow-hidden rounded-2xl border border-gold/40 bg-gradient-to-r from-primary/10 via-gold/10 to-primary/10 p-6 text-center shadow-gold">
          <div className="flex items-center justify-center gap-3">
            <h1 className="font-serif text-3xl font-semibold tracking-tight md:text-4xl">
              Special
            </h1>
            <span className="rounded-full bg-primary px-4 py-1 font-serif text-2xl font-semibold text-primary-foreground md:text-3xl">
              Offer
            </span>
          </div>
          <p className="mt-3 text-sm md:text-base">
            <strong className="text-foreground">Save up to 54%</strong>
            <span className="mx-2 text-muted-foreground">+</span>
            <span className="font-semibold text-primary">21 Days Money Back Guarantee!</span>
          </p>
          <p className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">
            Offer ends today
          </p>
        </div>

        {/* Pay-now block */}
        <div className="mt-8 text-center">
          <h2 className="font-serif text-2xl font-semibold md:text-3xl">
            Pay now to contact matches
          </h2>
          <ul className="mt-5 inline-flex flex-col items-start gap-2 text-sm">
            {PERKS.map((p) => (
              <li key={p} className="flex items-start gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span className="text-foreground/85">{p}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Plan cards */}
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {PLANS.map((p) => {
            const isActive = selected === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelected(p.id)}
                className={`relative flex flex-col rounded-2xl border-2 p-6 text-left transition-all ${
                  isActive
                    ? "border-primary bg-primary/5 shadow-elegant"
                    : "border-border/60 bg-card hover:border-gold/50"
                }`}
              >
                {p.bestSeller && (
                  <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 gap-1 border-0 bg-gradient-brand text-primary-foreground">
                    <Star className="h-3 w-3 fill-current" /> BEST SELLING
                  </Badge>
                )}
                <div className="flex items-center justify-center">
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                      isActive ? "border-primary bg-primary" : "border-muted-foreground/40"
                    }`}
                  >
                    {isActive && <span className="h-2 w-2 rounded-full bg-primary-foreground" />}
                  </span>
                </div>
                <h3 className="mt-4 text-center font-serif text-xl font-bold uppercase tracking-wide text-foreground">
                  {p.name}
                </h3>
                <div className="my-4 h-px w-full bg-border/60" />
                <p className="text-center text-sm text-foreground/80">{p.duration}</p>
                <p className="mt-3 text-center text-sm font-semibold text-emerald-600">
                  {p.saveLabel}
                </p>
                <div className="mt-3 text-center">
                  <p className="text-sm text-muted-foreground line-through">
                    {fmtINR(p.oldPrice)}
                  </p>
                  <p className="font-serif text-2xl font-bold text-foreground">
                    {fmtINR(p.price)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Pay CTA */}
        <div className="mt-8 flex justify-center">
          <Button
            size="lg"
            disabled={isPending}
            onClick={handlePay}
            className="min-w-[280px] bg-gradient-brand text-primary-foreground shadow-elegant hover:opacity-95"
          >
            {isPending ? "Processing..." : `Pay Now ${fmtINR(plan.price)}`}
          </Button>
        </div>

        {/* Trust strip */}
        <div className="mt-10 grid gap-4 text-center text-sm text-muted-foreground sm:grid-cols-3">
          <div className="flex flex-col items-center gap-1">
            <ShieldCheck className="h-5 w-5 text-gold" />
            <span><strong className="text-foreground">Secure</strong> payment</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <Sparkles className="h-5 w-5 text-gold" />
            <span><strong className="text-foreground">21-day</strong> money back</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <Crown className="h-5 w-5 text-gold" />
            <span><strong className="text-foreground">Verified</strong> premium members</span>
          </div>
        </div>

        <Card className="mt-10 border-dashed border-border/60 bg-muted/30 p-4 text-center text-xs text-muted-foreground">
          Pricing shown in INR. Payment integration is being finalised — your selection will be honoured at the listed price when checkout opens.
        </Card>
      </section>
    </SiteShell>
  );
}
