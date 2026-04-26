import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Users2, Tag, Flag, ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  listProfilesByVerification,
  listCasteRequests,
  listReports,
} from "@/lib/admin-helpers";

export const Route = createFileRoute("/admin/")({
  component: AdminIndex,
});

function AdminIndex() {
  const verifQ = useQuery({
    queryKey: ["admin-pending-verifications-count"],
    queryFn: () => listProfilesByVerification("pending"),
  });
  const castesQ = useQuery({
    queryKey: ["admin-pending-castes-count"],
    queryFn: () => listCasteRequests("pending"),
  });
  const reportsQ = useQuery({
    queryKey: ["admin-open-reports-count"],
    queryFn: () => listReports("open"),
  });

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <QueueCard
        to="/admin/verifications"
        icon={Users2}
        title="Profile verifications"
        body="Approve or reject newly submitted profiles."
        count={verifQ.data?.length}
        loading={verifQ.isLoading}
      />
      <QueueCard
        to="/admin/castes"
        icon={Tag}
        title="Caste / community requests"
        body="Review user-submitted communities."
        count={castesQ.data?.length}
        loading={castesQ.isLoading}
      />
      <QueueCard
        to="/admin/reports"
        icon={Flag}
        title="Profile reports"
        body="Investigate flagged profiles."
        count={reportsQ.data?.length}
        loading={reportsQ.isLoading}
      />
    </div>
  );
}

function QueueCard({
  to,
  icon: Icon,
  title,
  body,
  count,
  loading,
}: {
  to: "/admin/verifications" | "/admin/castes" | "/admin/reports";
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  body: string;
  count: number | undefined;
  loading: boolean;
}) {
  return (
    <Link to={to} className="group">
      <Card className="h-full border-border/60 p-6 transition-all group-hover:border-primary/40 group-hover:shadow-soft">
        <div className="flex items-start justify-between">
          <Icon className="h-7 w-7 text-primary" />
          {loading ? (
            <Badge variant="outline">…</Badge>
          ) : (
            <Badge className={count && count > 0 ? "bg-amber-500/15 text-amber-700 hover:bg-amber-500/15" : "bg-muted text-muted-foreground hover:bg-muted"}>
              {count ?? 0} pending
            </Badge>
          )}
        </div>
        <h3 className="mt-4 font-serif text-xl font-semibold">{title}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{body}</p>
        <div className="mt-4 inline-flex items-center text-sm font-medium text-primary">
          Open queue <ArrowRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </div>
      </Card>
    </Link>
  );
}
