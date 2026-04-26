import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Copy, MessageCircle, UserPlus, Check } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  REFERRAL_SHARE_MESSAGE,
  referralShareUrl,
  whatsappShareLink,
} from "@/lib/share-helpers";
import { getMyReferralStats } from "@/lib/referral-helpers";
import { trackEvent } from "@/lib/analytics";

export function ReferralCard() {
  const [copied, setCopied] = useState(false);
  const statsQ = useQuery({
    queryKey: ["my-referral-stats"],
    queryFn: getMyReferralStats,
  });

  const code = statsQ.data?.code ?? null;
  const count = statsQ.data?.count ?? 0;
  const url = code ? referralShareUrl(code) : "";

  const copy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Referral link copied");
      trackEvent("referral_link_copied", { code });
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy");
    }
  };

  return (
    <Card className="mt-8 border-gold/30 bg-gradient-to-br from-card to-gold/5 p-5 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 font-serif text-lg font-semibold text-foreground">
            <UserPlus className="h-5 w-5 text-gold" /> Invite Friends
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Share KalyanaSetu with family and friends.
          </p>
        </div>
        <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
          {count} {count === 1 ? "referral" : "referrals"}
        </span>
      </div>

      {code ? (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Input readOnly value={url} className="flex-1 font-mono text-xs" />
          <Button onClick={copy} variant="outline" size="sm">
            {copied ? <Check className="mr-1.5 h-4 w-4 text-emerald-600" /> : <Copy className="mr-1.5 h-4 w-4" />}
            Copy link
          </Button>
          <Button
            size="sm"
            className="bg-emerald-600 text-white hover:bg-emerald-700"
            onClick={() => {
              window.open(whatsappShareLink(REFERRAL_SHARE_MESSAGE, url), "_blank", "noopener");
              trackEvent("referral_shared", { code, channel: "whatsapp" });
            }}
          >
            <MessageCircle className="mr-1.5 h-4 w-4" /> WhatsApp
          </Button>
        </div>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">
          Complete your profile to unlock your invite link.
        </p>
      )}
    </Card>
  );
}
