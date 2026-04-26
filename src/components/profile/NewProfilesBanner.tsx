import { Sparkles } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { countNewProfiles } from "@/lib/discovery-helpers";

/** Subtle banner showing count of new profiles in the last 24h. */
export function NewProfilesBanner({ className = "" }: { className?: string }) {
  const q = useQuery({
    queryKey: ["new-profiles-24h"],
    queryFn: () => countNewProfiles(24),
    staleTime: 1000 * 60 * 10,
  });

  const count = q.data ?? 0;
  if (count <= 0) return null;

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-xs font-medium text-gold ${className}`}
    >
      <Sparkles className="h-3 w-3" />
      <span>
        <strong className="font-semibold">{count}</strong> new {count === 1 ? "profile" : "profiles"} added today
      </span>
    </div>
  );
}
