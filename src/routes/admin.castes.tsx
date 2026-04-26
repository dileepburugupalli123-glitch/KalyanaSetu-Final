import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, X, Tag } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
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
  listCasteRequests,
  approveCasteRequest,
  rejectCasteRequest,
  type CasteRequestStatus,
} from "@/lib/admin-helpers";

export const Route = createFileRoute("/admin/castes")({
  component: CastesPage,
});

function CastesPage() {
  const [tab, setTab] = useState<CasteRequestStatus>("pending");
  return (
    <Tabs value={tab} onValueChange={(v) => setTab(v as CasteRequestStatus)}>
      <TabsList>
        <TabsTrigger value="pending">Pending</TabsTrigger>
        <TabsTrigger value="approved">Approved</TabsTrigger>
        <TabsTrigger value="rejected">Rejected</TabsTrigger>
      </TabsList>
      <TabsContent value="pending" className="mt-4"><Queue status="pending" /></TabsContent>
      <TabsContent value="approved" className="mt-4"><Queue status="approved" /></TabsContent>
      <TabsContent value="rejected" className="mt-4"><Queue status="rejected" /></TabsContent>
    </Tabs>
  );
}

function Queue({ status }: { status: CasteRequestStatus }) {
  const q = useQuery({
    queryKey: ["admin-castes", status],
    queryFn: () => listCasteRequests(status),
  });

  if (q.isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-xl" />)}
      </div>
    );
  }
  const rows = q.data ?? [];
  if (rows.length === 0) {
    return (
      <Card className="border-dashed border-border/60 p-10 text-center text-muted-foreground">
        No requests in this queue.
      </Card>
    );
  }
  return (
    <div className="space-y-3">
      {rows.map((r) => <RequestRow key={r.id} req={r} status={status} />)}
    </div>
  );
}

function RequestRow({
  req,
  status,
}: {
  req: Awaited<ReturnType<typeof listCasteRequests>>[number];
  status: CasteRequestStatus;
}) {
  const qc = useQueryClient();
  const [rejectOpen, setRejectOpen] = useState(false);
  const [notes, setNotes] = useState(req.admin_notes ?? "");

  const approveMut = useMutation({
    mutationFn: () => approveCasteRequest({
      id: req.id,
      requested_name: req.requested_name,
      religion: req.religion,
      region: req.region,
    }),
    onSuccess: () => {
      toast.success("Caste approved and added to lookup");
      qc.invalidateQueries({ queryKey: ["admin-castes"] });
      qc.invalidateQueries({ queryKey: ["admin-pending-castes-count"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not approve"),
  });

  const rejectMut = useMutation({
    mutationFn: () => rejectCasteRequest(req.id, notes),
    onSuccess: () => {
      toast.success("Request rejected");
      qc.invalidateQueries({ queryKey: ["admin-castes"] });
      qc.invalidateQueries({ queryKey: ["admin-pending-castes-count"] });
      setRejectOpen(false);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not reject"),
  });

  return (
    <Card className="border-border/60 p-4">
      <div className="flex flex-wrap items-start gap-4">
        <div className="rounded-full bg-primary/10 p-3"><Tag className="h-5 w-5 text-primary" /></div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-serif text-lg font-semibold">{req.requested_name}</h3>
            <Badge variant="secondary">{req.religion}</Badge>
            {req.region && <Badge variant="outline">{req.region}</Badge>}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Submitted {new Date(req.created_at).toLocaleDateString()}
          </p>
          {req.admin_notes && (
            <p className="mt-2 rounded-md bg-muted/60 p-2 text-sm">
              <span className="font-medium">Notes:</span> {req.admin_notes}
            </p>
          )}
        </div>
        {status === "pending" && (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              size="sm"
              className="bg-gradient-brand text-primary-foreground"
              disabled={approveMut.isPending}
              onClick={() => approveMut.mutate()}
            >
              <Check className="mr-1 h-4 w-4" /> Approve
            </Button>
            <Button size="sm" variant="outline" onClick={() => setRejectOpen(true)}>
              <X className="mr-1 h-4 w-4" /> Reject
            </Button>
          </div>
        )}
        {status !== "pending" && (
          <Badge className={status === "approved" ? "bg-emerald-600/15 text-emerald-700 hover:bg-emerald-600/15" : "bg-muted text-muted-foreground hover:bg-muted"}>
            {status}
          </Badge>
        )}
      </div>

      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Reject request</DialogTitle></DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="rnotes">Notes (internal)</Label>
            <Textarea id="rnotes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectOpen(false)}>Cancel</Button>
            <Button variant="destructive" disabled={rejectMut.isPending} onClick={() => rejectMut.mutate()}>
              Confirm rejection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
