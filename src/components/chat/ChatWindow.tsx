import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Send, X, Loader2, Sparkles, ChevronLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getChatMessages, sendMessage, markMessagesAsRead } from "@/lib/chat-helpers";
import { toast } from "sonner";
import { ChatMessage } from "./ChatMessage";

interface ChatWindowProps {
  myProfileId: string;
  otherProfileId: string;
  otherName: string;
  onClose: () => void;
}

export function ChatWindow({ myProfileId, otherProfileId, otherName, onClose }: ChatWindowProps) {
  const [content, setContent] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  const { data: messages, isLoading } = useQuery({
    queryKey: ["chat", otherProfileId],
    queryFn: () => getChatMessages(myProfileId, otherProfileId),
    refetchInterval: 5000, 
  });

  const sendMutation = useMutation({
    mutationFn: (msg: string) => sendMessage(myProfileId, otherProfileId, msg),
    onSuccess: () => {
      setContent("");
      queryClient.invalidateQueries({ queryKey: ["chat", otherProfileId] });
    },
    onError: () => toast.error("Failed to send message"),
  });

  // Mark messages as read on mount and when new messages arrive
  useEffect(() => {
    if (messages?.some(m => !m.is_read && m.receiver_id === myProfileId)) {
      markMessagesAsRead(myProfileId, otherProfileId).then(() => {
        queryClient.invalidateQueries({ queryKey: ["unread-messages-count"] });
      });
    }
  }, [messages, myProfileId, otherProfileId, queryClient]);

  useEffect(() => {
    const channel = supabase
      .channel(`chat:${otherProfileId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `receiver_id=eq.${myProfileId}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["chat", otherProfileId] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [myProfileId, otherProfileId, queryClient]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    sendMutation.mutate(content.trim());
  };

  return (
    <div className="fixed bottom-0 right-0 z-50 w-full bg-card border border-border flex flex-col h-[100dvh] md:right-4 md:w-80 md:h-[450px] md:rounded-t-xl shadow-2xl animate-in slide-in-from-bottom duration-300">
      <div className="bg-primary px-4 py-3 flex items-center justify-between md:rounded-t-xl">
        <div className="flex items-center gap-2">
          <button onClick={onClose} className="mr-1 md:hidden">
            <ChevronLeft className="h-5 w-5 text-primary-foreground" />
          </button>
          <Sparkles className="h-4 w-4 text-gold animate-pulse" />
          <h3 className="text-sm font-semibold text-primary-foreground truncate max-w-[180px] md:max-w-[150px]">
            {otherName}
          </h3>
        </div>
        <button onClick={onClose} className="text-primary-foreground/80 hover:text-primary-foreground transition-colors">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 bg-muted/20 space-y-4">
        {isLoading ? (
          <div className="flex h-full items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : messages?.length === 0 ? (
          <div className="text-center mt-20 text-xs text-muted-foreground px-4 italic">
            Start your conversation with {otherName}!
          </div>
        ) : (
          messages?.map((m) => (
            <ChatMessage 
              key={m.id} 
              content={m.content} 
              timestamp={m.created_at} 
              isMe={m.sender_id === myProfileId} 
            />
          ))
        )}
      </div>

      <form onSubmit={handleSend} className="p-3 bg-card border-t border-border flex items-end gap-2 pb-safe md:pb-3">
        <Input 
          value={content} 
          onChange={(e) => setContent(e.target.value)} 
          placeholder="Type a message..." 
          className="h-10 text-sm rounded-2xl bg-muted/40 focus-visible:ring-gold/30" 
          autoFocus
        />
        <Button type="submit" size="icon" disabled={!content.trim() || sendMutation.isPending} className="h-10 w-10 shrink-0 rounded-full active:scale-95 transition-transform bg-gradient-brand text-primary-foreground shadow-sm">
          {sendMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </Button>
      </form>
    </div>
  );
}