import { Lock } from "lucide-react";

interface LockedFieldProps {
  label: string;
  unlocked: boolean;
  value: string | null | undefined;
  maskedText: string;
}

export function LockedField({ label, unlocked, value, maskedText }: LockedFieldProps) {
  return (
    <div className="flex flex-col">
      <dt className="text-xs uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-foreground">
        {unlocked ? (
          value || "—"
        ) : (
          <>
            <span className="text-muted-foreground/60">{maskedText}</span>
            <Lock className="h-3 w-3 text-gold" />
          </>
        )}
      </dd>
    </div>
  );
}