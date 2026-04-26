import { useState } from "react";
import { Check, X, ChevronDown, Heart } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import type { PreferenceMatchResult } from "@/lib/matching-helpers";

type Props = {
  result: PreferenceMatchResult | null;
  loading?: boolean;
  pronoun?: "his" | "her" | "their";
};

export function PreferenceMatch({ result, loading, pronoun = "their" }: Props) {
  const [expanded, setExpanded] = useState(false);

  if (loading) {
    return (
      <Card className="border-border/60 p-6">
        <div className="h-4 w-48 animate-pulse rounded bg-muted" />
        <div className="mt-4 h-2 w-full animate-pulse rounded bg-muted" />
      </Card>
    );
  }

  if (!result || result.total === 0) {
    return (
      <Card className="border-border/60 p-6">
        <div className="flex items-center gap-2">
          <Heart className="h-4 w-4 text-primary" />
          <h2 className="font-serif text-lg font-semibold">Preference match</h2>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          {pronoun === "her" ? "She hasn't" : pronoun === "his" ? "He hasn't" : "They haven't"} set
          partner preferences yet.
        </p>
      </Card>
    );
  }

  const pct = Math.round((result.matched / result.total) * 100);
  const tone =
    pct >= 80 ? "text-emerald-600" : pct >= 50 ? "text-amber-600" : "text-muted-foreground";

  return (
    <Card className="border-gold/40 bg-gradient-hero p-6 shadow-soft">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Heart className="h-4 w-4 text-primary" />
            <h2 className="font-serif text-lg font-semibold">Preference match</h2>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            You match{" "}
            <span className={`font-semibold ${tone}`}>
              {result.matched} / {result.total}
            </span>{" "}
            of {pronoun} preferences.
          </p>
        </div>
        <div className={`font-serif text-3xl font-semibold ${tone}`}>{pct}%</div>
      </div>

      <Progress value={pct} className="mt-4 h-2" />

      <Button
        variant="ghost"
        size="sm"
        className="mt-4 w-full"
        onClick={() => setExpanded((e) => !e)}
      >
        {expanded ? "Hide details" : "Show detailed checklist"}
        <ChevronDown
          className={`ml-1 h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`}
        />
      </Button>

      {expanded && (
        <ul className="mt-3 space-y-2 border-t border-border/60 pt-4">
          {result.checks.map((c) => (
            <li
              key={c.label}
              className="flex items-start justify-between gap-3 rounded-md bg-card/60 p-3 text-sm"
            >
              <div className="min-w-0">
                <p className="font-medium text-foreground">{c.label}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Wants: <span className="text-foreground/80">{c.theirPref}</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  You: <span className="text-foreground/80">{c.yourValue}</span>
                </p>
              </div>
              {c.matched ? (
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600/15 text-emerald-700">
                  <Check className="h-4 w-4" />
                </span>
              ) : (
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-destructive/15 text-destructive">
                  <X className="h-4 w-4" />
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
