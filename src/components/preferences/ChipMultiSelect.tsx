import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type ChipOption<T extends string = string> = { value: T; label: string };

interface Props<T extends string> {
  options: ChipOption<T>[];
  value: T[];
  onChange: (next: T[]) => void;
  helper?: string;
  className?: string;
}

export function ChipMultiSelect<T extends string>({
  options,
  value,
  onChange,
  helper,
  className,
}: Props<T>) {
  const set = new Set(value);
  function toggle(v: T) {
    if (set.has(v)) onChange(value.filter((x) => x !== v));
    else onChange([...value, v]);
  }
  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const active = set.has(opt.value);
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => toggle(opt.value)}
              className="focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-full"
            >
              <Badge
                variant={active ? "default" : "outline"}
                className={cn(
                  "cursor-pointer px-3 py-1 text-sm transition-colors",
                  active
                    ? "bg-primary text-primary-foreground hover:bg-primary/90"
                    : "hover:bg-muted",
                )}
              >
                {opt.label}
              </Badge>
            </button>
          );
        })}
      </div>
      {helper && (
        <p className="text-xs text-muted-foreground">{helper}</p>
      )}
    </div>
  );
}
