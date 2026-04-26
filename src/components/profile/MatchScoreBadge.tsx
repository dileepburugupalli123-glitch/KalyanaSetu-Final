import { Heart } from "lucide-react";

/** Compact circular % match badge for cards. */
export function MatchScoreBadge({
  score,
  className = "",
}: {
  score: number | null | undefined;
  className?: string;
}) {
  if (score == null) return null;
  const tone =
    score >= 75
      ? "bg-emerald-600 text-white"
      : score >= 50
        ? "bg-amber-500 text-white"
        : "bg-muted text-foreground";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold shadow-sm ${tone} ${className}`}
      title={`${score}% Match`}
    >
      <Heart className="h-3 w-3" /> {score}% Match
    </span>
  );
}
