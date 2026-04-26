import { cn } from "@/lib/utils";

export function NotificationDot({ className }: { className?: string }) {
  return (
    <span className={cn("absolute -right-1 -top-1 flex h-2.5 w-2.5", className)}>
      {/* The outer glowing/pinging ring */}
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75"></span>
      {/* The solid center dot */}
      <span className="relative inline-flex h-2.5 w-2.5 rounded-full border-2 border-background bg-primary"></span>
    </span>
  );
}