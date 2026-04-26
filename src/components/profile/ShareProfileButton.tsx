import { useState } from "react";
import { Share2, Copy, MessageCircle, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  PROFILE_SHARE_MESSAGE,
  profileShareUrl,
  whatsappShareLink,
} from "@/lib/share-helpers";
import { trackEvent } from "@/lib/analytics";

export function ShareProfileButton({
  profileCode,
  referralCode,
  variant = "outline",
  size = "sm",
}: {
  profileCode: string;
  referralCode?: string | null;
  variant?: "outline" | "ghost" | "default";
  size?: "sm" | "default";
}) {
  const [copied, setCopied] = useState(false);
  const url = profileShareUrl(profileCode, referralCode);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${PROFILE_SHARE_MESSAGE} ${url}`);
      setCopied(true);
      toast.success("Link copied");
      trackEvent("profile_shared", { profile_code: profileCode, channel: "copy" });
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy link");
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant={variant} size={size}>
          <Share2 className="mr-1.5 h-4 w-4" /> Share
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem
          onClick={() => {
            window.open(whatsappShareLink(PROFILE_SHARE_MESSAGE, url), "_blank", "noopener");
            trackEvent("profile_shared", { profile_code: profileCode, channel: "whatsapp" });
          }}
        >
          <MessageCircle className="mr-2 h-4 w-4 text-emerald-600" /> WhatsApp
        </DropdownMenuItem>
        <DropdownMenuItem onClick={copy}>
          {copied ? (
            <Check className="mr-2 h-4 w-4 text-emerald-600" />
          ) : (
            <Copy className="mr-2 h-4 w-4" />
          )}
          Copy link
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
