import { cn } from "@/lib/utils";

interface ChatMessageProps {
  content: string;
  timestamp: string;
  isMe: boolean;
}

export function ChatMessage({ content, timestamp, isMe }: ChatMessageProps) {
  return (
    <div className={cn("flex flex-col mb-4", isMe ? "items-end" : "items-start")}>
      <div
        className={cn(
          "max-w-[85%] rounded-2xl px-4 py-2 text-sm shadow-sm",
          isMe
            ? "bg-primary text-primary-foreground rounded-tr-none"
            : "bg-muted text-foreground rounded-tl-none"
        )}
      >
        <p className="leading-relaxed whitespace-pre-wrap break-words">{content}</p>
      </div>
      <span className="mt-1 text-[10px] text-muted-foreground px-1">
        {new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
      </span>
    </div>
  );
}