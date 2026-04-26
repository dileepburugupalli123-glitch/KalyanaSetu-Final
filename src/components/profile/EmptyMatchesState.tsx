import { Sparkles, Settings2 } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { RecommendationCard } from "./RecommendationCard";
import type { SearchResultRow } from "@/lib/search-helpers";

/**
 * Empty-state shown when strict matching returns 0 profiles.
 * Always displays a positive "we're matching" message + fallback profiles.
 */
export function EmptyMatchesState({
  fallback,
  loading,
  ctaTo = "/me/preferences",
}: {
  fallback: SearchResultRow[];
  loading?: boolean;
  ctaTo?: "/me/preferences" | "/onboarding";
}) {
  return (
    <div className="mt-6 rounded-2xl border border-gold/30 bg-gradient-to-br from-primary/5 via-card to-gold/5 p-6 shadow-soft">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-gradient-brand text-primary-foreground">
            <Sparkles className="h-5 w-5" />
            <span className="absolute -inset-0.5 animate-ping rounded-full bg-primary/30" aria-hidden />
          </span>
          <div>
            <p className="font-serif text-lg font-semibold text-foreground">
              We are finding the best matches for you
            </p>
            <p className="text-sm text-muted-foreground">
              Meanwhile, here are a few profiles you might like.
            </p>
          </div>
        </div>
        <Button asChild variant="outline" className="border-gold/40">
          <Link to={ctaTo}>
            <Settings2 className="mr-1.5 h-4 w-4" /> Update Preferences
          </Link>
        </Button>
      </div>

      {loading ? (
        <div className="mt-5 flex gap-4 overflow-hidden">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-[340px] w-[220px] shrink-0 animate-pulse rounded-lg bg-muted/40"
            />
          ))}
        </div>
      ) : fallback.length > 0 ? (
        <div className="mt-5 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {fallback.map((p) => (
            <RecommendationCard key={p.id} profile={p} />
          ))}
        </div>
      ) : (
        <p className="mt-5 text-sm text-muted-foreground">
          New members join every day — check back soon.
        </p>
      )}
    </div>
  );
}
