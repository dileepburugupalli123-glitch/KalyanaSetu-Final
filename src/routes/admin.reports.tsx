import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Flag, ExternalLink, Eye, CheckCircle2, XCircle } from "lucide-react";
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
  listReports,
  setReportStatus,
  type ReportStatus,
  type ReportRow,
} from "@/lib/admin-helpers";

export const Route = createFileRoute("/admin/reports")({
  component: ReportsPage,
});

function ReportsPage() {
  const [tab, setTab] = useState<ReportStatus>("open");
  return (
    <Tabs value={tab} onValueChange={(v) => setTab(v as ReportStatus)}>
      <TabsList>
        <TabsTrigger value="open">Open</TabsTrigger>
        <TabsTrigger value="reviewing">Reviewing</TabsTrigger>
        <TabsTrigger value="resolved">Resolved</TabsTrigger>
        <TabsTrigger value="dismissed">Dismissed</TabsTrigger>
      </TabsList>
      <TabsContent value="open" className="mt-4"><Queue status="open" /></TabsContent>
      <TabsContent value="reviewing" className="mt-4"><Queue status="reviewing" /></TabsContent>
      <TabsContent value="resolved" className="mt-4"><Queue status="resolved" /></TabsContent>
      <TabsContent value="dismissed" className="mt-4"><Queue status="dismissed" /></TabsContent>
    </Tabs>
  );
}

function Queue({ status }: { status: ReportStatus }) {
  const q = useQuery({
    queryKey: ["admin-reports", status],
    queryFn: () => listReports(status),
  });
  if (q.isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-xl" />)}
      </div>
    );
  }
  const rows = q.data ?? [];
  if (rows.length === 0) {
    return (
      <Card className="border-dashed border-border/60 p-10 text-center text-muted-foreground">
        No reports in this queue.
      </Card>
    );
  }
  return (
    <div className="space-y-3">
      {rows.map((r) => <ReportRowCard key={r.id} report={r} />)}
    </div>
  );
}

function ReportRowCard({ report }: { report: ReportRow }) {
  const qc = useQueryClient();
  const [resolveOpen, setResolveOpen] = useState<null | "resolved" | "dismissed">(null);
  const [notes, setNotes] = useState(report.admin_notes ?? "");

  const mut = useMutation({
    mutationFn: (input: { newStatus: ReportStatus; notes?: string }) =>
      setReportStatus(report.id, input.newStatus, input.notes ?? null),
    onSuccess: () => {
      toast.success("Report updated");
      qc.invalidateQueries({ queryKey: ["admin-reports"] });
      qc.invalidateQueries({ queryKey: ["admin-open-reports-count"] });
      setResolveOpen(null);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not update"),
  });

  return (
    <Card className="border-border/60 p-4">
      <div className="flex flex-wrap items-start gap-4">
        <div className="rounded-full bg-destructive/10 p-3"><Flag className="h-5 w-5 text-destructive" /></div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="destructive" className="capitalize">{report.reason.replace(/_/g, " ")}</Badge>
            {report.reported_profile?.profile_code && (
              <Badge variant="outline" className="font-mono text-xs">
                {report.reported_profile.profile_code}
              </Badge>
            )}
            <span className="text-xs text-muted-foreground">
              {new Date(report.created_at).toLocaleString()}
            </span>
          </div>
          {report.reported_profile?.full_name && (
            <p className="mt-1 text-sm font-medium">{report.reported_profile.full_name}</p>
          )}
          {report.details && (
            <p className="mt-2 rounded-md bg-muted/60 p-2 text-sm italic">"{report.details}"</p>
          )}
          {report.admin_notes && (
            <p className="mt-2 rounded-md bg-amber-500/10 p-2 text-sm">
              <span className="font-medium">Admin notes:</span> {report.admin_notes}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {report.reported_profile?.profile_code && (
            <Button asChild size="sm" variant="ghost">
              <Link to="/profile/$profileCode" params={{ profileCode: report.reported_profile.profile_code }}>
                <ExternalLink className="mr-1 h-4 w-4" /> View
              </Link>
            </Button>
          )}
          {report.status === "open" && (
            <Button size="sm" variant="outline" disabled={mut.isPending}
              onClick={() => mut.mutate({ newStatus: "reviewing" })}>
              <Eye className="mr-1 h-4 w-4" /> Reviewing
            </Button>
          )}
          {report.status !== "resolved" && (
            <Button size="sm" className="bg-gradient-brand text-primary-foreground"
              onClick={() => setResolveOpen("resolved")}>
              <CheckCircle2 className="mr-1 h-4 w-4" /> Resolve
            </Button>
          )}
          {report.status !== "dismissed" && (
            <Button size="sm" variant="outline" onClick={() => setResolveOpen("dismissed")}>
              <XCircle className="mr-1 h-4 w-4" /> Dismiss
            </Button>
          )}
        </div>
      </div>

      <Dialog open={resolveOpen !== null} onOpenChange={(o) => !o && setResolveOpen(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{resolveOpen === "resolved" ? "Resolve report" : "Dismiss report"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="rep-notes">Internal notes (optional)</Label>
            <Textarea id="rep-notes" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResolveOpen(null)}>Cancel</Button>
            <Button
              disabled={mut.isPending}
              onClick={() => resolveOpen && mut.mutate({ newStatus: resolveOpen, notes })}
            >
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
