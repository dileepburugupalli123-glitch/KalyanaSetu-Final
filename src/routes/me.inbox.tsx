import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowLeft,
  Check,
  Clock,
  Crown,
  Heart,
  Inbox as InboxIcon,
  BadgeCheck,
  Lock,
  MailCheck,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  X,
} from "lucide-react";
import { SiteShell } from "@/components/SiteShell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { requireAuth } from "@/lib/route-guards";
import {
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
import { ChatWindow } from "@/components/chat/ChatWindow";
import { PremiumUpgradeDialog } from "@/components/profile/PremiumUpgradeDialog";

export const Route = createFileRoute("/me/inbox")({
  beforeLoad: () => requireAuth("/me/inbox"),
  head: () => ({
    meta: [
      { title: "Inbox — KalyanaSetu" },
      { name: "description", content: "Your interests and shortlists on KalyanaSetu." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: InboxPage,
});

function InboxPage() {
  const receivedQ = useQuery({
    queryKey: ["interests-received"],
    queryFn: listReceivedInterests,
  });
  const sentQ = useQuery({
    queryKey: ["interests-sent"],
    queryFn: listSentInterests,
  });
  const meQ = useQuery({ queryKey: ["my-profile"], queryFn: getMyProfile });
  const iAmPaid = !!meQ.data?.is_paid_member;

  const pendingReceived = (receivedQ.data ?? []).filter((r) => r.status === "pending");
  const awaitingSent = (sentQ.data ?? []).filter((r) => r.status === "pending");
  // Call Requests = mutually accepted interests in either direction
  const acceptedReceived = (receivedQ.data ?? []).filter((r) => r.status === "accepted");
  const acceptedSent = (sentQ.data ?? []).filter((r) => r.status === "accepted");
  const callRequests = [...acceptedReceived, ...acceptedSent];

  return (
    <SiteShell>
      <section className="container mx-auto max-w-4xl px-4 py-10">
        <Link to="/dashboard" className="mb-3 inline-flex items-center text-sm text-muted-foreground hover:text-primary">
          <ArrowLeft className="mr-1 h-4 w-4" /> Back to dashboard
        </Link>
        <h1 className="mt-3 font-serif text-3xl font-semibold">Messages</h1>
        <p className="text-muted-foreground">
          Received interests, those awaiting a response, and call requests from mutual matches.
        </p>

        {!iAmPaid && (
          <Card className="mt-4 flex flex-wrap items-center justify-between gap-3 border-amber-500/40 bg-gradient-to-r from-amber-500/10 to-yellow-600/10 p-4">
            <div className="flex items-center gap-2 text-sm">
              <Crown className="h-4 w-4 text-amber-600" />
              <span><strong>Premium members</strong> can call &amp; message mutual matches directly.</span>
            </div>
            <Button asChild size="sm" className="bg-gradient-brand text-primary-foreground">
              <Link to="/upgrade">Upgrade</Link>
            </Button>
          </Card>
        )}

        <Tabs defaultValue="received" className="mt-6">
          <TabsList>
            <TabsTrigger value="received">
              <InboxIcon className="mr-1.5 h-4 w-4" />
              Received {pendingReceived.length > 0 && (
                <Badge className="ml-1.5 h-5 min-w-5 justify-center px-1.5 text-[10px]">
                  {pendingReceived.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="awaiting">
              <Clock className="mr-1.5 h-4 w-4" /> Awaiting response
              {awaitingSent.length > 0 && (
                <Badge variant="secondary" className="ml-1.5 h-5 min-w-5 justify-center px-1.5 text-[10px]">
                  {awaitingSent.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="calls">
              <Phone className="mr-1.5 h-4 w-4" /> Call requests
              {callRequests.length > 0 && (
                <Badge variant="secondary" className="ml-1.5 h-5 min-w-5 justify-center px-1.5 text-[10px]">
                  {callRequests.length}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="received" className="mt-4">
            <ReceivedList rows={pendingReceived} loading={receivedQ.isLoading} />
          </TabsContent>
          <TabsContent value="awaiting" className="mt-4">
            <SentList rows={awaitingSent} loading={sentQ.isLoading} />
          </TabsContent>
          <TabsContent value="calls" className="mt-4">
            <CallRequestList rows={callRequests} loading={receivedQ.isLoading || sentQ.isLoading} iAmPaid={iAmPaid} />
          </TabsContent>
        </Tabs>
      </section>
    </SiteShell>
  );
}

function CallRequestList({
  rows,
  loading,
  iAmPaid,
}: {
  rows: InboxRow[];
  loading: boolean;
  iAmPaid: boolean;
}) {
  const [upgradeProfile, setUpgradeProfile] = useState<{ name: string } | null>(null);
  const [activeChat, setActiveChat] = useState<{ id: string; name: string } | null>(null);
  const meQ = useQuery({ queryKey: ["my-profile"], queryFn: getMyProfile });
  const navigate = useNavigate();

  if (loading) return <ListSkeleton />;
  if (rows.length === 0) {
    return (
      <EmptyState
        icon={Phone}
        title="No mutual matches yet"
        body="When you and another member both accept an interest, you'll be able to call or message them here."
        cta={{ to: "/search", label: "Browse profiles" }}
      />
    );
  }
  return (
    <div className="space-y-3">
      {rows.map((r) => (
        <PersonCard
          key={r.id}
          row={r}
          actions={
            <>
              <Button
                size="sm"
                onClick={() => {
                  if (!iAmPaid) {
                    setUpgradeProfile({ name: r.other?.full_name || 'this member' });
                  } else {
                    toast.success(`Calling ${r.other?.full_name || 'Member'}...`);
                  }
                }}
                className={iAmPaid ? "bg-gradient-brand text-primary-foreground" : ""}
                variant={iAmPaid ? "default" : "outline"}
              >
                {iAmPaid ? <Phone className="mr-1 h-4 w-4" /> : <Lock className="mr-1 h-4 w-4" />}
                Call now
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  if (!iAmPaid && r.other) {
                    setUpgradeProfile({ name: r.other?.full_name || 'this member' });
                  } else if (r.other?.id) {
                    setActiveChat({ id: r.other.id, name: r.other.full_name || 'Member' });
                  }
                }}
              >
                {iAmPaid ? <MessageCircle className="mr-1 h-4 w-4" /> : <Lock className="mr-1 h-4 w-4" />}
                Message
              </Button>
            </>
          }
        />
      ))}

      <PremiumUpgradeDialog 
        open={!!upgradeProfile} 
        onOpenChange={(open) => !open && setUpgradeProfile(null)}
        memberName={upgradeProfile?.name}
      />

      {activeChat && meQ.data?.id && (
        <ChatWindow
          myProfileId={meQ.data.id}
          otherProfileId={activeChat.id}
          otherName={activeChat.name}
          onClose={() => setActiveChat(null)}
        />
      )}
    </div>
  );
}

function ReceivedList({ rows, loading }: { rows: InboxRow[]; loading: boolean }) {
  const qc = useQueryClient();
  const respondMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "accepted" | "declined" }) =>
      respondToInterest(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["interests-received"] });
      toast.success("Response saved");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not respond"),
  });

  if (loading) return <ListSkeleton />;
  if (rows.length === 0) {
    return (
      <EmptyState
        icon={InboxIcon}
        title="No interests yet"
        body="When someone sends you an interest, it'll show up here."
      />
    );
  }

  return (
    <div className="space-y-3">
      {rows.map((r) => (
        <PersonCard
          key={r.id}
          row={r}
          actions={
            r.status === "pending" ? (
              <>
                <Button
                  size="sm"
                  className="bg-gradient-brand text-primary-foreground"
                  onClick={() => respondMut.mutate({ id: r.id, status: "accepted" })}
                  disabled={respondMut.isPending}
                >
                  <Check className="mr-1 h-4 w-4" /> Accept
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => respondMut.mutate({ id: r.id, status: "declined" })}
                  disabled={respondMut.isPending}
                >
                  <X className="mr-1 h-4 w-4" /> Decline
                </Button>
              </>
            ) : (
              <StatusBadge status={r.status} />
            )
          }
        />
      ))}
    </div>
  );
}

function SentList({ rows, loading }: { rows: InboxRow[]; loading: boolean }) {
  const qc = useQueryClient();
  const withdrawMut = useMutation({
    mutationFn: withdrawInterest,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["interests-sent"] });
      toast.success("Interest withdrawn");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not withdraw"),
  });

  if (loading) return <ListSkeleton />;
  if (rows.length === 0) {
    return (
      <EmptyState
        icon={Send}
        title="No interests sent"
        body="Browse profiles and send a personal interest when you find someone you'd like to connect with."
        cta={{ to: "/search", label: "Browse profiles" }}
      />
    );
  }

  return (
    <div className="space-y-3">
      {rows.map((r) => (
        <PersonCard
          key={r.id}
          row={r}
          actions={
            <>
              <StatusBadge status={r.status} />
              {r.status === "pending" && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => withdrawMut.mutate(r.id)}
                  disabled={withdrawMut.isPending}
                >
                  <X className="mr-1 h-4 w-4" /> Withdraw
                </Button>
              )}
            </>
          }
        />
      ))}
    </div>
  );
}


function PersonCard({
  row,
  actions,
  hideStatusMeta,
}: {
  row: InboxRow;
  actions: React.ReactNode;
  hideStatusMeta?: boolean;
}) {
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
  
  // Check if user was active in the last 5 minutes
  const isOnline = o.last_active_at 
    ? (new Date().getTime() - new Date(o.last_active_at).getTime() < 1000 * 60 * 5)
    : false;

  return (
    <Card className="border-border/60 p-4">
      <div className="flex flex-wrap items-start gap-4">
        <Avatar className="relative h-14 w-14">
          <AvatarFallback className="bg-primary/15 text-primary">{initials}</AvatarFallback>
          {isOnline && (
            <span className="absolute bottom-0 right-0 block h-3 w-3 rounded-full border-2 border-background bg-emerald-500" title="Online now" />
          )}
        </Avatar>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-serif text-lg font-semibold leading-tight">
              {o.full_name ?? "Member"}
            </h3>
            <span className="text-xs text-muted-foreground">{o.profile_code}</span>
            {o.verification_status === "verified" && (
              <BadgeCheck className="h-4 w-4 text-blue-500" />
            )}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-muted-foreground">
            {age != null && <span>{age} yrs</span>}
            {ht && <><span>·</span><span>{ht}</span></>}
            {o.religion && <><span>·</span><span>{o.religion}</span></>}
          </div>
          {loc && (
            <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
              <div className="flex flex-1 items-center gap-1">
                <MapPin className="h-3 w-3" /> {loc}
              </div>
              {o.last_active_at && (
                <span className="text-[10px]">
                  {formatLastSeen(o.last_active_at)}
                </span>
              )}
            </div>
          )}
          {row.message && !hideStatusMeta && (
            <p className="mt-2 rounded-md bg-muted/60 p-2 text-sm italic text-foreground/80">
              "{row.message}"
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {o.profile_code && (
            <Button asChild size="sm" variant="ghost">
              <Link to="/profile/$profileCode" params={{ profileCode: o.profile_code }}>
                View
              </Link>
            </Button>
          )}
          {actions}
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
      <Icon className="h-3.5 w-3.5" /> {m.label}
    </Badge>
  );
}

function EmptyState({
  icon: Icon,
  title,
  body,
  cta,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  body: string;
  cta?: { to: "/search"; label: string };
}) {
  return (
    <Card className="border-dashed border-border/60 p-10 text-center">
      <Icon className="mx-auto h-10 w-10 text-muted-foreground/60" />
      <h3 className="mt-3 font-serif text-xl font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{body}</p>
      {cta && (
        <Button asChild className="mt-4 bg-gradient-brand text-primary-foreground">
          {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
          <Link to={cta.to} search={{ page: 1 } as any}>{cta.label}</Link>
        </Button>
      )}
    </Card>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <Skeleton key={i} className="h-24 w-full rounded-xl" />
      ))}
    </div>
  );
}
