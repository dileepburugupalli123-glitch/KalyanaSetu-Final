import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Heart, HeartOff, Bookmark, BookmarkCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  getInterestTo,
  isShortlisted,
  sendInterest,
  toggleShortlist,
  withdrawInterest,
} from "@/lib/connections-helpers";

interface Props {
  receiverProfileId: string;
}

export function InterestActions({ receiverProfileId }: Props) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");

  const interestQ = useQuery({
    queryKey: ["interest-to", receiverProfileId],
    queryFn: () => getInterestTo(receiverProfileId),
  });
  const shortlistedQ = useQuery({
    queryKey: ["shortlisted", receiverProfileId],
    queryFn: () => isShortlisted(receiverProfileId),
  });

  const sendMut = useMutation({
    mutationFn: (msg: string) => sendInterest(receiverProfileId, msg),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["interest-to", receiverProfileId] });
      qc.invalidateQueries({ queryKey: ["interests-sent"] });
      setOpen(false);
      setMessage("");
      toast.success("Interest sent");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not send interest"),
  });

  const withdrawMut = useMutation({
    mutationFn: (id: string) => withdrawInterest(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["interest-to", receiverProfileId] });
      qc.invalidateQueries({ queryKey: ["interests-sent"] });
      toast.success("Interest withdrawn");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not withdraw"),
  });

  const shortlistMut = useMutation({
    mutationFn: () => toggleShortlist(receiverProfileId),
    onSuccess: (added) => {
      qc.invalidateQueries({ queryKey: ["shortlisted", receiverProfileId] });
      qc.invalidateQueries({ queryKey: ["my-shortlist"] });
      toast.success(added ? "Added to shortlist" : "Removed from shortlist");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not update shortlist"),
  });

  const interest = interestQ.data;
  const isPending = interest?.status === "pending";
  const isAccepted = interest?.status === "accepted";
  const isDeclined = interest?.status === "declined";
  const isShort = shortlistedQ.data === true;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {isAccepted && (
          <Badge className="gap-1 bg-emerald-600/15 text-emerald-700 hover:bg-emerald-600/20">
            <Heart className="h-3.5 w-3.5 fill-current" /> Interest accepted
          </Badge>
        )}
        {isDeclined && (
          <Badge variant="outline" className="gap-1 text-muted-foreground">
            Interest declined
          </Badge>
        )}

        {isPending ? (
          <Button
            variant="outline"
            onClick={() => interest && withdrawMut.mutate(interest.id)}
            disabled={withdrawMut.isPending}
          >
            <X className="mr-1.5 h-4 w-4" /> Withdraw interest
          </Button>
        ) : !isAccepted ? (
          <Button
            className="bg-gradient-brand text-primary-foreground"
            onClick={() => setOpen(true)}
          >
            <Heart className="mr-1.5 h-4 w-4" /> Send interest
          </Button>
        ) : null}

        <Button
          variant="outline"
          onClick={() => shortlistMut.mutate()}
          disabled={shortlistMut.isPending || shortlistedQ.isLoading}
        >
          {isShort ? (
            <>
              <BookmarkCheck className="mr-1.5 h-4 w-4 text-primary" /> Shortlisted
            </>
          ) : (
            <>
              <Bookmark className="mr-1.5 h-4 w-4" /> Shortlist
            </>
          )}
        </Button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Send interest</DialogTitle>
            <DialogDescription>
              Add a short personal note (optional). Be respectful and genuine.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Message</Label>
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Hi, I liked your profile and would love to connect…"
              rows={4}
              maxLength={500}
            />
            <p className="text-right text-xs text-muted-foreground">
              {message.length}/500
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={sendMut.isPending}>
              Cancel
            </Button>
            <Button
              onClick={() => sendMut.mutate(message.trim())}
              disabled={sendMut.isPending}
              className="bg-gradient-brand text-primary-foreground"
            >
              {sendMut.isPending ? "Sending…" : (
                <>
                  <Heart className="mr-1.5 h-4 w-4" /> Send interest
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function NotInterestedNote() {
  return (
    <p className="text-xs text-muted-foreground">
      <HeartOff className="mr-1 inline h-3 w-3" />
      You can withdraw or change your mind anytime.
    </p>
  );
}
