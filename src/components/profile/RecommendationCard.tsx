import { Link } from "@tanstack/react-router";
import { MapPin } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ageFromDob, cmToFtIn, type SearchResultRow } from "@/lib/search-helpers";
import { TrustBadges } from "./TrustBadges";
import { MatchScoreBadge } from "./MatchScoreBadge";

export function RecommendationCard({
  profile,
  matchScore,
}: {
  profile: SearchResultRow & {
    verification_status?: string | null;
    profile_complete_pct?: number | null;
  };
  matchScore?: number | null;
}) {
  const age = ageFromDob(profile.dob);
  const height = cmToFtIn(profile.height_cm);
  const initials = (profile.full_name ?? "?")
    .split(/\s+/)
    .map((s) => s[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const location = [profile.city, profile.country].filter(Boolean).join(", ");

  return (
    <Link
      to="/profile/$profileCode"
      params={{ profileCode: profile.profile_code ?? "" }}
      className="group block w-[220px] shrink-0 snap-start"
    >
      <Card className="h-full overflow-hidden border-border/60 bg-card transition-all duration-300 hover:-translate-y-1 hover:border-gold/50 hover:shadow-gold">
        <div className="relative flex aspect-[3/4] items-center justify-center bg-gradient-hero">
          <Avatar className="h-24 w-24 border-2 border-gold/40">
            <AvatarFallback className="bg-primary/10 text-2xl font-serif text-primary">
              {initials}
            </AvatarFallback>
          </Avatar>
          {matchScore != null && (
            <span className="absolute left-2 top-2">
              <MatchScoreBadge score={matchScore} />
            </span>
          )}
        </div>
        <div className="space-y-1 p-3">
          <p className="truncate font-serif text-sm font-semibold text-foreground group-hover:text-primary">
            {profile.full_name ?? "Member"}
          </p>
          <p className="text-xs text-muted-foreground">
            {[age ? `${age} yrs` : null, height].filter(Boolean).join(" · ")}
          </p>
          {location && (
            <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
              <MapPin className="h-3 w-3" /> {location}
            </p>
          )}
          <TrustBadges
            verified={profile.verification_status ?? "verified"}
            premium={profile.is_paid_member}
            lastActiveAt={profile.last_active_at}
            size="sm"
          />
        </div>
      </Card>
    </Link>
  );
}

