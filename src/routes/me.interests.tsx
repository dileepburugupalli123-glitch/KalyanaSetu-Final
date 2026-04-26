import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowLeft,
  Check,
  Crown,
  Heart,
  MailCheck,
  MapPin,
  MessageCircle,
  Send,
  Inbox as InboxIcon,
  X,
} from "lucide-react";
import { SiteShell } from "@/components/SiteShell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { requireAuth } from "@/lib/route-guards";
import {
  hasMutualAcceptedInterest,
  listReceivedInterests,
  listSentInterests,
  respondToInterest,
  withdrawInterest,
  type InboxRow,
  type InterestStatus,
} from "@/lib/connections-helpers";
import { ageFromDob, cmToFtIn } from "@/lib/search-helpers";
import { formatLastSeen } from "@/lib/presence-helpers";
import { getMyProfile } from "@/lib/profile-helpers";
import { PremiumUpgradeDialog } from "@/components/profile/PremiumUpgradeDialog";

export const Route = createFileRoute("/me/interests")({
  beforeLoad: () => requireAuth("/me/interests"),
  head: () => ({
    meta: [
      { title: "Interests — KalyanaSetu" },
      { name: "description", content: "Interests received & sent on KalyanaSetu." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: InterestsPage,
});

type Section = "received" | "sent";
type Filter = "all" | InterestStatus;

const RECEIVED_FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "accepted", label: "Accepted / replied" },
  { key: "declined", label: "Declined" },
];
const SENT_FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "accepted", label: "Accepted / replied" },
  { key: "declined", label: "Declined" },
];

function InterestsPage() {
  const [section, setSection] = useState<Section>("received");
  const [filter, setFilter] = useState<Filter>("all");
  const [upgradeProfile, setUpgradeProfile] = useState<{ name: string } | null>(null);

  const receivedQ = useQuery({ queryKey: ["interests-received"], queryFn: listReceivedInterests });
  const sentQ = useQuery({ queryKey: ["interests-sent"], queryFn: listSentInterests });
  const meQ = useQuery({ queryKey: ["my-profile"], queryFn: getMyProfile });

  const iAmPaid = !!meQ.data?.is_paid_member;
  const received = receivedQ.data ?? [];
  const sent = sentQ.data ?? [];

  function countBy(rows: InboxRow[], status: Filter) {
    if (status === "all") return rows.length;
    return rows.filter((r) => r.status === status).length;
  }

  const activeRows = (section === "received" ? received : sent).filter((r) =>
    filter === "all" ? true : r.status === filter,
  );
  const loading = section === "received" ? receivedQ.isLoading : sentQ.isLoading;

  return (
    <SiteShell>
      <section className="container mx-auto max-w-6xl px-4 py-8">
        <Link to="/dashboard" className="inline-flex items-center text-sm text-muted-foreground hover:text-primary">
          <ArrowLeft className="mr-1 h-4 w-4" /> Back to dashboard
        </Link>
        <h1 className="mt-3 font-serif text-3xl font-semibold">Interests</h1>
        <p className="text-muted-foreground">
          Manage interests received from members and the ones you've sent.
        </p>

        <Card className="mt-4 flex flex-wrap items-center justify-between gap-3 border-amber-500/40 bg-gradient-to-r from-amber-500/10 to-yellow-600/10 p-4">
          <div className="flex items-center gap-2 text-sm">
            <Crown className="h-4 w-4 text-amber-600" />
            <span><strong>Premium members</strong> can call &amp; message mutual matches directly.</span>
          </div>
          <Button asChild size="sm" className="bg-gradient-brand text-primary-foreground">
            <Link to="/upgrade">Upgrade</Link>
          </Button>
        </Card>

        <div className="mt-6 grid gap-6 lg:grid-cols-[260px_1fr]">
          {/* Sidebar */}
          <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start">
            <SidebarSection
              title="Interests Received"
              filters={RECEIVED_FILTERS}
              section="received"
              activeSection={section}
              activeFilter={filter}
              counts={(f) => countBy(received, f)}
              onSelect={(f) => {
                setSection("received");
                setFilter(f);
              }}
            />
            <SidebarSection
              title="Interests Sent"
              filters={SENT_FILTERS}
              section="sent"
              activeSection={section}
              activeFilter={filter}
              counts={(f) => countBy(sent, f)}
              onSelect={(f) => {
                setSection("sent");
                setFilter(f);
              }}
            />
          </aside>

          {/* Main panel */}
          <main>
            <div className="mb-3 flex items-baseline gap-2">
              <h2 className="font-serif text-xl font-semibold">
                {section === "received" ? "Interests received" : "Interests sent"}
                {filter !== "all" && (
                  <span className="ml-2 text-sm font-normal text-muted-foreground">
                    · {filter}
                  </span>
                )}
              </h2>
              <span className="text-sm text-muted-foreground">({activeRows.length})</span>
            </div>

            {loading ? (
              <ListSkeleton />
            ) : activeRows.length === 0 ? (
              <EmptyState section={section} filter={filter} />
            ) : (
              <div className="space-y-3">
                {activeRows.map((r) => (
                  <PersonCard 
                    key={r.id} 
                    row={r} 
                    section={section} 
                    iAmPaid={iAmPaid} 
                    onUpgradeRequest={(name) => setUpgradeProfile({ name })}
                  />
                ))}
              </div>
            )}
          </main>
        </div>

        <PremiumUpgradeDialog 
          open={!!upgradeProfile} 
          onOpenChange={(open) => !open && setUpgradeProfile(null)}
          memberName={upgradeProfile?.name}
        />
      </section>
    </SiteShell>
  );
}

function SidebarSection({
  title,
  filters,
  section,
  activeSection,
  activeFilter,
  counts,
  onSelect,
}: {
  title: string;
  filters: { key: Filter; label: string }[];
  section: Section;
  activeSection: Section;
  activeFilter: Filter;
  counts: (f: Filter) => number;
  onSelect: (f: Filter) => void;
}) {
  return (
    <Card className="border-border/60 p-4">
      <h3 className="mb-2 font-serif text-base font-semibold text-foreground">{title}</h3>
      <ul className="space-y-1">
        {filters.map((f) => {
          const isActive = section === activeSection && f.key === activeFilter;
          const count = counts(f.key);
          return (
            <li key={f.key}>
              <button
                type="button"
                onClick={() => onSelect(f.key)}
                className={`flex w-full items-center justify-between rounded-md px-3 py-1.5 text-sm transition-colors ${
                  isActive
                    ? "bg-primary/10 font-semibold text-primary"
                    : "text-foreground/80 hover:bg-muted"
                }`}
              >
                <span>{f.label}</span>
                {count > 0 && (
                  <Badge variant={isActive ? "default" : "secondary"} className="h-5 min-w-5 px-1.5 text-[10px]">
                    {count}
                  </Badge>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function PersonCard({
  row,
  section,
  iAmPaid,
  onUpgradeRequest,
}: {
  row: InboxRow;
  section: Section;
  iAmPaid: boolean;
  onUpgradeRequest: (name: string) => void;
}) {
  const qc = useQueryClient();
  const respondMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "accepted" | "declined" }) =>
      respondToInterest(id, status),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ["interests-received"] });
      qc.invalidateQueries({ queryKey: ["my-profile"] });
      if (variables.status === "accepted") {
        toast.success("It's a Match!", {
          description: "You can now view each other's contact details if you have a premium plan.",
        });
      } else {
        toast.success("Response saved");
      }
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not respond"),
  });
  const withdrawMut = useMutation({
    mutationFn: withdrawInterest,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["interests-sent"] });
      toast.success("Interest withdrawn");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not withdraw"),
  });

  const o = row.other;
  if (!o) {
    return (
      <Card className="border-border/60 p-4 text-sm text-muted-foreground">
        Profile no longer available.
      </Card>
    );
  }
  const initials =
    (o.full_name ?? o.profile_code ?? "?")
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase())
      .join("") || "?";
  const age = ageFromDob(o.dob);
  const ht = cmToFtIn(o.height_cm);
  const loc = [o.city, o.state, o.country].filter(Boolean).join(", ");

  return (
    <Card className="border-border/60 p-4">
      <div className="flex flex-wrap items-start gap-4">
        <Avatar className="h-16 w-16 border border-gold/40">
          <AvatarFallback className="bg-primary/10 font-serif text-lg text-primary">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-serif text-lg font-semibold leading-tight">
              {o.full_name ?? "Member"}
            </h3>
            <StatusBadge status={row.status} />
            {o.verification_status === "verified" && (
              <BadgeCheck className="h-4 w-4 text-blue-500" />
            )}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {o.profile_code} · {formatLastSeen(o.last_active_at)}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-muted-foreground">
            {age != null && <span>{age} yrs</span>}
            {ht && <><span>·</span><span>{ht}</span></>}
            {o.religion && <><span>·</span><span>{o.religion}</span></>}
          </div>
          {loc && (
            <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin className="h-3 w-3" /> {loc}
            </div>
          )}
          {row.message && (
            <p className="mt-2 rounded-md bg-muted/60 p-2 text-sm italic text-foreground/80">
              "{row.message}"
            </p>
          )}
        </div>
        <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
          {o.profile_code && (
            <Button asChild size="sm" variant="ghost">
              <Link to="/profile/$profileCode" params={{ profileCode: o.profile_code }}>
                View
              </Link>
            </Button>
          )}

          {/* Advanced Action Buttons with Premium Guard */}
          <div className="flex gap-2">
            <Button
              size="sm"
              variant={iAmPaid ? "default" : "outline"}
              className={iAmPaid ? "bg-gradient-brand text-primary-foreground" : "border-gold/30 text-gold"}
              onClick={() => {
                if (!iAmPaid) {
                  onUpgradeRequest(o.full_name || 'Member');
                } else {
                  toast.success("Call request initiated");
                }
              }}
            >
              <Phone className="mr-1 h-4 w-4" /> Call Now
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="border-gold/30 text-gold"
              onClick={() => {
                if (!iAmPaid) {
                  onUpgradeRequest(o.full_name || 'Member');
                }
              }}
            >
              <MessageCircle className="mr-1 h-4 w-4" /> Message
            </Button>
          </div>

          {section === "received" && row.status === "pending" && (
            <>
              <Button
                size="sm"
                className="bg-gradient-brand text-primary-foreground"
                onClick={() => respondMut.mutate({ id: row.id, status: "accepted" })}
                disabled={respondMut.isPending}
              >
                <Check className="mr-1 h-4 w-4" /> Accept
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => respondMut.mutate({ id: row.id, status: "declined" })}
                disabled={respondMut.isPending}
              >
                <X className="mr-1 h-4 w-4" /> Decline
              </Button>
            </>
          )}

          {section === "sent" && row.status === "pending" && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => withdrawMut.mutate(row.id)}
              disabled={withdrawMut.isPending}
            >
              <X className="mr-1 h-4 w-4" /> Withdraw
            </Button>
          )}

          {row.status === "accepted" && (
            <Button asChild size="sm" variant="outline">
              <Link to="/me/inbox">
                <MessageCircle className="mr-1 h-4 w-4" /> Open in Messages
              </Link>
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}

function StatusBadge({ status }: { status: InterestStatus }) {
  const map: Record<InterestStatus, { label: string; cls: string; icon: typeof Heart }> = {
    pending: { label: "Pending", cls: "bg-amber-500/15 text-amber-700", icon: Heart },
    accepted: { label: "Accepted", cls: "bg-emerald-600/15 text-emerald-700", icon: MailCheck },
    declined: { label: "Declined", cls: "bg-muted text-muted-foreground", icon: X },
    withdrawn: { label: "Withdrawn", cls: "bg-muted text-muted-foreground", icon: X },
  };
  const m = map[status];
  const Icon = m.icon;
  return (
    <Badge className={`gap-1 ${m.cls} hover:${m.cls}`}>
      <Icon className="h-3 w-3" /> {m.label}
    </Badge>
  );
}

function EmptyState({ section, filter }: { section: Section; filter: Filter }) {
  const Icon = section === "received" ? InboxIcon : Send;
  const title =
    section === "received"
      ? filter === "all"
        ? "No interests received yet"
        : `No ${filter} interests received`
      : filter === "all"
        ? "No interests sent yet"
        : `No ${filter} interests sent`;
  return (
    <Card className="border-dashed border-border/60 p-10 text-center">
      <Icon className="mx-auto h-10 w-10 text-muted-foreground/60" />
      <h3 className="mt-3 font-serif text-xl font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        {section === "received"
          ? "When members express interest, they'll appear here."
          : "Browse profiles and send interests to start conversations."}
      </p>
      <Button asChild className="mt-4 bg-gradient-brand text-primary-foreground">
        <Link to="/search" search={{ page: 1 }}>Browse profiles</Link>
      </Button>
    </Card>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <Skeleton key={i} className="h-28 w-full rounded-xl" />
      ))}
    </div>
  );
}
