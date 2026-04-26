import { BadgeCheck, Crown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatLastSeen, isOnline } from "@/lib/presence-helpers";

type Props = {
  verified?: boolean | string | null;
  premium?: boolean | null;
  lastActiveAt?: string | null;
  completePct?: number | null;
  size?: "sm" | "md";
  showLastSeen?: boolean;
  showCompletion?: boolean;
};

/**
 * Compact, reusable trust signals: Verified, Premium, Online/Active,
 * optional completion %. Designed to fit on cards or detail pages.
 */
export function TrustBadges({
  verified,
  premium,
  lastActiveAt,
  completePct,
  size = "sm",
  showLastSeen = true,
  showCompletion = false,
}: Props) {
  const isVerified = verified === true || verified === "verified";
  const online = isOnline(lastActiveAt);
  const sm = size === "sm";

  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${sm ? "text-[11px]" : "text-xs"}`}>
      {isVerified && (
        <Badge className="gap-0.5 border-0 bg-emerald-600/15 px-1.5 py-0 text-emerald-700 hover:bg-emerald-600/15">
          <BadgeCheck className="h-3 w-3" /> Verified
        </Badge>
      )}
      {premium && (
        <Badge className="gap-0.5 border-0 bg-gradient-to-r from-amber-500 to-yellow-600 px-1.5 py-0 text-white">
          <Crown className="h-3 w-3" /> Premium
        </Badge>
      )}
      {showLastSeen && (
        <span className="flex items-center gap-1 text-muted-foreground">
          {online && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />}
          {formatLastSeen(lastActiveAt)}
        </span>
      )}
      {showCompletion && typeof completePct === "number" && completePct > 0 && (
        <Badge variant="outline" className="px-1.5 py-0">
          {completePct}% Complete
        </Badge>
      )}
    </div>
  );
}
