import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RecommendationCard } from "./RecommendationCard";
import { EmptyMatchesState } from "./EmptyMatchesState";
import type { SearchResultRow } from "@/lib/search-helpers";

interface Props {
  title: string;
  subtitle?: string;
  profiles: SearchResultRow[];
  loading?: boolean;
  emptyText?: string;
  /** Optional fallback profiles shown via EmptyMatchesState when `profiles` is empty. */
  fallbackProfiles?: SearchResultRow[];
  /** Optional map of profile.id -> match score for badge overlay. */
  matchScores?: Record<string, number | null | undefined>;
}

export function ProfileCarousel({
  title,
  subtitle,
  profiles,
  loading,
  emptyText,
  fallbackProfiles,
  matchScores,
}: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollBy = (dir: 1 | -1) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * (el.clientWidth * 0.8), behavior: "smooth" });
  };

  const showFallback = !loading && profiles.length === 0 && fallbackProfiles !== undefined;

  return (
    <section className="mt-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          {title && <h2 className="font-serif text-2xl font-semibold text-foreground">{title}</h2>}
          {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
        </div>
        {profiles.length > 0 && (
          <div className="flex gap-2">
            <Button
              size="icon"
              variant="outline"
              onClick={() => scrollBy(-1)}
              aria-label="Scroll left"
              className="h-9 w-9 rounded-full border-gold/40 hover:bg-gold/10"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant="outline"
              onClick={() => scrollBy(1)}
              aria-label="Scroll right"
              className="h-9 w-9 rounded-full border-gold/40 hover:bg-gold/10"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="mt-5 flex gap-4 overflow-hidden">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-[340px] w-[220px] shrink-0 animate-pulse rounded-lg bg-muted/40"
            />
          ))}
        </div>
      ) : showFallback ? (
        <EmptyMatchesState fallback={fallbackProfiles!} />
      ) : profiles.length === 0 ? (
        <p className="mt-6 rounded-md border border-dashed border-border/60 bg-muted/20 p-6 text-center text-sm text-muted-foreground">
          {emptyText ?? "No recommendations yet — set your preferences to see matches here."}
        </p>
      ) : (
        <div
          ref={scrollRef}
          className="mt-5 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-4 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {profiles.map((p) => (
            <RecommendationCard
              key={p.id}
              profile={p}
              matchScore={matchScores && p.id ? matchScores[p.id] : undefined}
            />
          ))}
        </div>
      )}
    </section>
  );
}
