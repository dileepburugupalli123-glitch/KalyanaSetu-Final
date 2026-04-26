import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  BadgeCheck,
  Briefcase,
  Crown,
  EyeOff,
  GraduationCap,
  MapPin,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ageFromDob, cmToFtIn, type SearchResultRow } from "@/lib/search-helpers";
import { hideProfile } from "@/lib/matching-helpers";
import { formatLastSeen, isOnline } from "@/lib/presence-helpers";
import { MatchScoreBadge } from "./MatchScoreBadge";

export function ProfileResultCard({
  profile,
  matchScore,
}: {
  profile: SearchResultRow;
  matchScore?: number | null;
}) {
  const qc = useQueryClient();
  const hideMut = useMutation({
    mutationFn: () => hideProfile(profile.id ?? ""),
    onSuccess: () => {
      toast.success("Profile hidden from your search");
      qc.invalidateQueries({ queryKey: ["search-profiles"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not hide"),
  });

  const age = ageFromDob(profile.dob);
  const height = cmToFtIn(profile.height_cm);
  const initials = (profile.full_name ?? "?")
    .split(/\s+/)
    .map((s) => s[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const location = [profile.city, profile.state, profile.country]
    .filter(Boolean)
    .join(", ");
  const online = isOnline(profile.last_active_at);

  return (
    <Card className="group relative flex flex-col overflow-hidden border-border/60 bg-card transition-all hover:-translate-y-0.5 hover:shadow-gold">
      {profile.is_paid_member && (
        <div className="absolute right-3 top-3 z-10">
          <Badge className="gap-1 border-0 bg-gradient-to-r from-amber-500 to-yellow-600 text-white shadow-md">
            <Crown className="h-3 w-3" /> Premium
          </Badge>
        </div>
      )}
      {typeof matchScore === "number" && (
        <div className="absolute left-3 top-3 z-10">
          <MatchScoreBadge score={matchScore} />
        </div>
      )}

      <div className="flex items-center gap-4 border-b border-border/60 bg-gradient-hero/30 p-5">
        <div className="relative">
          <Avatar className="h-16 w-16 border border-gold/40">
            <AvatarFallback className="bg-primary/10 font-serif text-lg text-primary">
              {initials || "K"}
            </AvatarFallback>
          </Avatar>
          {online && (
            <span
              className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-card bg-emerald-500 shadow"
              title="Online now"
            />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-serif text-lg font-semibold">
            {profile.full_name ?? "KalyanaSetu Member"}
          </h3>
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            {profile.profile_code}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {[age && `${age} yrs`, height, profile.religion]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
            <Badge className="gap-0.5 border-0 bg-emerald-600/15 px-1.5 py-0 text-emerald-700 hover:bg-emerald-600/15">
              <BadgeCheck className="h-2.5 w-2.5" /> Verified
            </Badge>
            <span className="text-muted-foreground">
              {formatLastSeen(profile.last_active_at)}
            </span>
          </div>
        </div>
      </div>

      <div className="flex-1 space-y-2 p-5 text-sm text-muted-foreground">
        {location && (
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-gold" />
            <span className="truncate">{location}</span>
          </div>
        )}
        {profile.education && (
          <div className="flex items-center gap-2">
            <GraduationCap className="h-3.5 w-3.5 shrink-0 text-gold" />
            <span className="truncate">{profile.education}</span>
          </div>
        )}
        {profile.profession && (
          <div className="flex items-center gap-2">
            <Briefcase className="h-3.5 w-3.5 shrink-0 text-gold" />
            <span className="truncate">{profile.profession}</span>
          </div>
        )}
        {profile.mother_tongue && (
          <Badge variant="outline" className="mt-1 text-xs">
            {profile.mother_tongue}
          </Badge>
        )}
      </div>

      <div className="flex items-center gap-2 border-t border-border/60 p-3">
        <Button
          asChild
          className="flex-1 bg-gradient-brand text-primary-foreground"
          size="sm"
        >
          <Link
            to="/profile/$profileCode"
            params={{ profileCode: profile.profile_code ?? "" }}
          >
            View profile
          </Link>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => hideMut.mutate()}
          disabled={hideMut.isPending}
          title="Don't show me this profile again"
          aria-label="Hide profile"
        >
          <EyeOff className="h-4 w-4" />
        </Button>
      </div>
    </Card>
  );
}
