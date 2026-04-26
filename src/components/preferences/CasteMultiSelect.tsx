import { useState } from "react";
import { Check, ChevronsUpDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export type CasteOption = { id: string; name: string; religion: string };

interface Props {
  options: CasteOption[];
  value: string[];
  onChange: (next: string[]) => void;
  loading?: boolean;
}

export function CasteMultiSelect({ options, value, onChange, loading }: Props) {
  const [open, setOpen] = useState(false);
  const selectedSet = new Set(value);
  const selected = options.filter((o) => selectedSet.has(o.id));

  function toggle(id: string) {
    if (selectedSet.has(id)) onChange(value.filter((v) => v !== id));
    else onChange([...value, id]);
  }

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between font-normal"
          >
            {loading
              ? "Loading communities…"
              : value.length
                ? `${value.length} selected`
                : "Search communities…"}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-[--radix-popover-trigger-width] p-0"
          align="start"
        >
          <Command>
            <CommandInput placeholder="Search community…" />
            <CommandList>
              <CommandEmpty>No communities found.</CommandEmpty>
              <CommandGroup>
                {options.map((opt) => {
                  const active = selectedSet.has(opt.id);
                  return (
                    <CommandItem
                      key={opt.id}
                      value={`${opt.name} ${opt.religion}`}
                      onSelect={() => toggle(opt.id)}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          active ? "opacity-100" : "opacity-0",
                        )}
                      />
                      <span className="flex-1">{opt.name}</span>
                      <span className="ml-2 text-xs text-muted-foreground">
                        {opt.religion}
                      </span>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.map((s) => (
            <Badge
              key={s.id}
              variant="secondary"
              className="gap-1 pr-1"
            >
              {s.name}
              <button
                type="button"
                onClick={() => toggle(s.id)}
                className="ml-1 rounded-full hover:bg-muted-foreground/20"
                aria-label={`Remove ${s.name}`}
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
