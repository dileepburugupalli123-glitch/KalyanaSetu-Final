import { supabase } from "@/integrations/supabase/client";

export interface ChatMessage {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  created_at: string;
  is_read: boolean;
}

export async function sendMessage(senderProfileId: string, receiverProfileId: string, content: string) {
  const { error } = await supabase.from("messages").insert({
    sender_id: senderProfileId,
    receiver_id: receiverProfileId,
    content,
    is_read: false
  });

  if (error) throw error;
}

export async function getChatMessages(myProfileId: string, otherProfileId: string) {
  const { data, error } = await supabase
    .from("messages")
    .select("*")
    .or(`and(sender_id.eq.${myProfileId},receiver_id.eq.${otherProfileId}),and(sender_id.eq.${otherProfileId},receiver_id.eq.${myProfileId})`)
    .order("created_at", { ascending: true });

  if (error) throw error;
  return data as ChatMessage[];
}

/** Mark all messages from a specific sender to me as read */
export async function markMessagesAsRead(myProfileId: string, senderProfileId: string) {
  const { error } = await supabase
    .from("messages")
    .update({ is_read: true })
    .eq("receiver_id", myProfileId)
    .eq("sender_id", senderProfileId)
    .eq("is_read", false);
  if (error) throw error;
}

export async function getGlobalUnreadCount(myProfileId: string) {
  const { count } = await supabase
    .from("messages")
    .select("*", { count: 'exact', head: true })
    .eq("receiver_id", myProfileId)
    .eq("is_read", false);

  return count || 0;
}