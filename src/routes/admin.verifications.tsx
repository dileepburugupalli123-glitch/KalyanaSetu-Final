import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, X, ExternalLink, MapPin, Calendar, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  listProfilesByVerification,
  setVerificationStatus,
  getProfilePrimaryPhotoSigned,
  type VerificationStatus,
} from "@/lib/admin-helpers";
import { ageFromDob } from "@/lib/search-helpers";

export const Route = createFileRoute("/admin/verifications")({
  component: VerificationsPage,
});

function VerificationsPage() {
  const [tab, setTab] = useState<VerificationStatus>("pending");

  return (
    <Tabs value={tab} onValueChange={(v) => setTab(v as VerificationStatus)}>
      <TabsList>
        <TabsTrigger value="pending">Pending</TabsTrigger>
        <TabsTrigger value="verified">Verified</TabsTrigger>
        <TabsTrigger value="rejected">Rejected</TabsTrigger>
      </TabsList>
      <TabsContent value="pending" className="mt-4"><Queue status="pending" /></TabsContent>
      <TabsContent value="verified" className="mt-4"><Queue status="verified" /></TabsContent>
      <TabsContent value="rejected" className="mt-4"><Queue status="rejected" /></TabsContent>
    </Tabs>
  );
}

function Queue({ status }: { status: VerificationStatus }) {
  const q = useQuery({
    queryKey: ["admin-verifications", status],
    queryFn: () => listProfilesByVerification(status),
  });

  if (q.isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-32 w-full rounded-xl" />
        ))}
      </div>
    );
  }
  const rows = q.data ?? [];
  if (rows.length === 0) {
    return (
      <Card className="border-dashed border-border/60 p-10 text-center text-muted-foreground">
        No profiles in this queue.
      </Card>
    );
  }
  return (
    <div className="rounded-lg border border-border/60 bg-card overflow-hidden">
      <table className="w-full text-left text-sm">
        <thead className="bg-muted/50 border-b border-border/60">
          <tr>
            <th className="px-4 py-3 font-medium text-foreground">Member Name</th>
            <th className="px-4 py-3 font-medium text-foreground">Profile Code</th>
            <th className="px-4 py-3 font-medium text-foreground">Submitted On</th>
            <th className="px-4 py-3 font-medium text-foreground text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/60">
          {rows.map((p) => (
            <ProfileRow key={p.id} profile={p} status={status} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ProfileRow({
  profile,
  status,
}: {
  profile: Awaited<ReturnType<typeof listProfilesByVerification>>[number];
  status: VerificationStatus;
}) {
  const qc = useQueryClient();
  const [reviewOpen, setReviewOpen] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
  const [notes, setNotes] = useState(profile.verification_notes ?? "");

  const photoQ = useQuery({
    queryKey: ["admin-profile-photo", profile.id],
    queryFn: () => getProfilePrimaryPhotoSigned(profile.id),
  });

  const mut = useMutation({
    mutationFn: async (input: { newStatus: VerificationStatus; notes?: string }) => {
      const updateData: any = {
        verification_status: input.newStatus,
        verification_notes: input.notes ?? null,
      };

      if (input.newStatus === "verified") {
        updateData.is_active = true;
      }

      const { error } = await supabase
        .from("profiles")
        .update(updateData)
        .eq("id", profile.id);

      if (error) throw error;
    },
    onSuccess: (_, vars) => {
      const successMsg = vars.newStatus === "verified" 
        ? "Profile verified and activated" 
        : "Changes requested from user";
        
      toast.success(successMsg);
      qc.invalidateQueries({ queryKey: ["admin-verifications"] });
      qc.invalidateQueries({ queryKey: ["admin-pending-verifications-count"] });
      setReviewOpen(false);
      setIsRejecting(false);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not update"),
  });

  const age = ageFromDob(profile.dob);

  return (
    <tr className="hover:bg-muted/30 transition-colors">
      <td className="px-4 py-4 font-medium text-foreground">{profile.full_name || "Unnamed"}</td>
      <td className="px-4 py-4 text-muted-foreground font-mono text-xs">{profile.profile_code}</td>
      <td className="px-4 py-4 text-muted-foreground">{new Date(profile.created_at).toLocaleDateString()}</td>
      <td className="px-4 py-4 text-right">
        <Button size="sm" variant="outline" onClick={() => setReviewOpen(true)}>
          Review Profile
        </Button>
      </td>

      <Dialog open={reviewOpen} onOpenChange={setReviewOpen}>
        <DialogContent className="max-w-2xl border-border/60">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">Review Member: {profile.profile_code}</DialogTitle>
          </DialogHeader>

          <div className="grid gap-6 md:grid-cols-2 mt-4">
            {/* Photo Column */}
            <div className="space-y-2">
              <Label className="text-muted-foreground uppercase tracking-wider text-[10px]">Primary Identity Photo</Label>
              <div className="aspect-[3/4] overflow-hidden rounded-xl border border-border/60 bg-muted">
                <Avatar className="h-full w-full rounded-none">
                  {photoQ.data && <AvatarImage src={photoQ.data} alt={profile.full_name ?? ""} className="object-cover" />}
                  <AvatarFallback className="rounded-none bg-primary/10 text-primary text-3xl font-serif">
                    {(profile.full_name ?? "?").charAt(0)}
                  </AvatarFallback>
                </Avatar>
              </div>
            </div>

            {/* Details Column */}
            <div className="flex flex-col justify-between space-y-4">
              <div className="space-y-4">
                <div>
                  <Label className="text-gold uppercase tracking-wider text-[10px]">Personal Info</Label>
                  <div className="mt-1">
                    <p className="text-xl font-semibold text-foreground leading-tight">{profile.full_name}</p>
                    <p className="text-sm text-muted-foreground">{age} yrs · {profile.gender} · {profile.religion}</p>
                  </div>
                </div>

                <div>
                  <Label className="text-gold uppercase tracking-wider text-[10px]">Education & Profession</Label>
                  <div className="mt-1 space-y-1">
                    <p className="text-sm font-medium text-foreground">{profile.education || "Not specified"}</p>
                    <p className="text-sm text-muted-foreground">{profile.profession || "No profession provided"}</p>
                    <p className="text-sm text-muted-foreground">{profile.employer || "Private employer"}</p>
                  </div>
                </div>
              </div>

              {isRejecting ? (
                <div className="space-y-3 rounded-lg bg-destructive/5 p-4 border border-destructive/20 animate-in fade-in zoom-in-95 duration-200">
                  <Label htmlFor="notes" className="text-destructive">Reason for Requesting Changes</Label>
                  <Textarea
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Profile photo is blurry, please re-upload a clear portrait."
                    rows={3}
                    className="bg-background"
                  />
                  <div className="flex gap-2">
                    <Button 
                      size="sm" 
                      variant="destructive" 
                      className="flex-1"
                      disabled={mut.isPending}
                      onClick={() => mut.mutate({ newStatus: "rejected", notes })}
                    >
                      Send to User
                    </Button>
                    <Button 
                      size="sm" 
                      variant="ghost" 
                      onClick={() => setIsRejecting(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-2 pt-2">
                  <Button
                    className="w-full bg-gradient-brand text-primary-foreground shadow-elegant h-11"
                    disabled={mut.isPending}
                    onClick={() => mut.mutate({ newStatus: "verified", notes: "" })}
                  >
                    <Check className="mr-2 h-4 w-4" /> Approve Profile
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full h-11"
                    onClick={() => setIsRejecting(true)}
                  >
                    <X className="mr-2 h-4 w-4" /> Request Changes
                  </Button>
                </div>
              )}
            </div>
          </div>
          
          <div className="mt-6 flex items-center justify-between border-t border-border/60 pt-4">
            <Button asChild variant="ghost" size="sm">
              <Link to="/profile/$profileCode" params={{ profileCode: profile.profile_code || "" }} target="_blank">
                <ExternalLink className="mr-2 h-4 w-4" /> Open Full Preview
              </Link>
            </Button>
            <p className="text-[10px] text-muted-foreground italic">
              Verification makes this profile visible in search results.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </tr>
  );
}
