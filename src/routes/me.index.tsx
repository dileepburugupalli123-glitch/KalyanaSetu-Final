import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowRight,
  BadgeCheck,
  Camera,
  Eye,
  EyeOff,
  Heart,
  Inbox as InboxIcon,
  LogOut,
  Pencil,
  Phone,
  Settings,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { SiteShell } from "@/components/SiteShell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getMyProfile, updateMyProfile } from "@/lib/profile-helpers";
import { getProfilePhotosSigned } from "@/lib/profile-detail-helpers";
import { ageFromDob, cmToFtIn } from "@/lib/search-helpers";
import { requireAuth } from "@/lib/route-guards";
import type { Database } from "@/integrations/supabase/types";

type ProfileVis = Database["public"]["Enums"]["profile_visibility"];
type PhotoVis = Database["public"]["Enums"]["photo_visibility"];
type ContactVis = Database["public"]["Enums"]["contact_visibility"];

export const Route = createFileRoute("/me/")({
  beforeLoad: () => requireAuth("/me"),
  head: () => ({
    meta: [
      { title: "My profile — KalyanaSetu" },
      { name: "description", content: "Manage your KalyanaSetu profile, photos, and visibility." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MePage,
});

function MePage() {
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const profileQ = useQuery({
    queryKey: ["my-profile"],
    queryFn: getMyProfile,
    enabled: !!user,
  });
  const profile = profileQ.data;

  const photosQ = useQuery({
    queryKey: ["profile-photos", profile?.id],
    queryFn: () => getProfilePhotosSigned(profile!.id),
    enabled: !!profile?.id,
  });

  const [profileVis, setProfileVis] = useState<ProfileVis | null>(null);
  const [photoVis, setPhotoVis] = useState<PhotoVis | null>(null);
  const [contactVis, setContactVis] = useState<ContactVis | null>(null);
  const [isActive, setIsActive] = useState<boolean | null>(null);

  useEffect(() => {
    if (!profile) return;
    setProfileVis(profile.profile_visibility);
    setPhotoVis(profile.photo_visibility);
    setContactVis(profile.contact_visibility);
    setIsActive(profile.is_active);
  }, [profile]);

  const visMutation = useMutation({
    mutationFn: updateMyProfile,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-profile"] });
      toast.success("Saved");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save"),
  });

  const primaryPhoto = useMemo(
    () => (photosQ.data ?? []).find((p) => p.is_primary) ?? photosQ.data?.[0] ?? null,
    [photosQ.data],
  );

  if (loading || !user || profileQ.isLoading) {
    return (
      <SiteShell>
        <div className="container mx-auto px-4 py-20 text-center text-muted-foreground">
          Loading…
        </div>
      </SiteShell>
    );
  }

  if (!profile) {
    return (
      <SiteShell>
        <section className="container mx-auto max-w-2xl px-4 py-20 text-center">
          <h1 className="font-serif text-3xl font-semibold">Finish onboarding first</h1>
          <p className="mt-3 text-muted-foreground">
            Set up your profile to view and manage it here.
          </p>
          <Button asChild className="mt-6 bg-gradient-brand text-primary-foreground">
            <Link to="/onboarding">Start onboarding</Link>
          </Button>
        </section>
      </SiteShell>
    );
  }

  const pct = profile.profile_complete_pct ?? 0;
  const age = ageFromDob(profile.dob);
  const ht = cmToFtIn(profile.height_cm);
  const verified = profile.verification_status === "verified";
  const initials =
    (profile.full_name ?? user.email ?? "?")
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase())
      .join("") || "?";

  return (
    <SiteShell>
      <section className="container mx-auto max-w-5xl px-4 py-10">
        {/* Header */}
        <Card className="overflow-hidden border-border/60">
          <div className="grid gap-0 md:grid-cols-[200px_1fr]">
            <div className="bg-gradient-to-br from-primary/10 to-gold/10">
              <Avatar className="h-full w-full rounded-none aspect-square md:aspect-auto md:h-full">
                {primaryPhoto?.signedUrl && (
                  <AvatarImage
                    src={primaryPhoto.signedUrl}
                    alt={profile.full_name ?? "Your photo"}
                    className="h-full w-full object-cover"
                  />
                )}
                <AvatarFallback className="rounded-none bg-primary/20 text-3xl text-primary">
                  {initials}
                </AvatarFallback>
              </Avatar>
            </div>

            <div className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-gold">
                    {profile.profile_code}
                  </p>
                  <h1 className="mt-1 font-serif text-3xl font-semibold leading-tight">
                    {profile.full_name ?? user.email}
                  </h1>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                    {age != null && <span>{age} yrs</span>}
                    {ht && <><span>·</span><span>{ht}</span></>}
                    {profile.religion && <><span>·</span><span>{profile.religion}</span></>}
                    {profile.city && <><span>·</span><span>{profile.city}</span></>}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {verified ? (
                    <Badge className="gap-1 bg-emerald-600/15 text-emerald-700 hover:bg-emerald-600/20">
                      <BadgeCheck className="h-3.5 w-3.5" /> Verified
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="gap-1">
                      <ShieldCheck className="h-3.5 w-3.5" /> {titleCase(profile.verification_status)}
                    </Badge>
                  )}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                <Button asChild className="bg-gradient-brand text-primary-foreground">
                  <Link to="/onboarding">
                    <Pencil className="mr-1.5 h-4 w-4" />
                    {pct < 100 ? "Continue editing" : "Edit details"}
                  </Link>
                </Button>
                {verified && (
                  <Button asChild variant="outline">
                    <Link
                      to="/profile/$profileCode"
                      params={{ profileCode: profile.profile_code }}
                    >
                      <Eye className="mr-1.5 h-4 w-4" /> View as others see me
                    </Link>
                  </Button>
                )}
                <Button asChild variant="outline">
                  <Link to="/me/preferences">
                    <Settings className="mr-1.5 h-4 w-4" /> Partner preferences
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to="/me/interests">
                    <Heart className="mr-1.5 h-4 w-4" /> Interests
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to="/me/inbox">
                    <InboxIcon className="mr-1.5 h-4 w-4" /> Inbox
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </Card>

        {/* Completeness */}
        <Card className="mt-6 border-gold/40 bg-gradient-hero p-6 shadow-gold">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex-1 min-w-[240px]">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-gold" />
                <h3 className="font-serif text-xl font-semibold text-foreground">
                  Profile completeness
                </h3>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {pct < 100
                  ? "Complete profiles get up to 5× more match interest."
                  : "Beautifully done — your profile is fully complete."}
              </p>
              <Progress value={pct} className="mt-3 h-2" />
              <p className="mt-1 text-xs text-muted-foreground">{pct}% complete</p>
            </div>
            <Button asChild className="bg-gradient-brand text-primary-foreground">
              <Link to="/onboarding">
                {pct < 100 ? "Continue onboarding" : "Edit details"}
                <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </Card>

        {/* Quick edit shortcuts */}
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <ShortcutCard
            icon={UserRound}
            title="Personal & family"
            desc="Name, age, height, family background."
            to="/onboarding"
            search={{ step: 1 }}
          />
          <ShortcutCard
            icon={Camera}
            title="Photos"
            desc="Manage your gallery and primary photo."
            to="/onboarding"
            search={{ step: 7 }}
          />
          <ShortcutCard
            icon={Settings}
            title="Partner preferences"
            desc="Refine the matches you want to see."
            to="/me/preferences"
          />
        </div>

        {/* Privacy & visibility */}
        <Card className="mt-6 border-border/60 p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
            <h2 className="font-serif text-xl font-semibold">Privacy & visibility</h2>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Control who can find your profile, view your photos, and see your contact details.
          </p>
          <Separator className="my-5" />

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Eye className="h-4 w-4 text-muted-foreground" /> Profile visibility
              </Label>
              <Select
                value={profileVis ?? undefined}
                onValueChange={(v) => {
                  const next = v as ProfileVis;
                  setProfileVis(next);
                  visMutation.mutate({ profile_visibility: next });
                }}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="public">Public — show in search</SelectItem>
                  <SelectItem value="members_only">Members only</SelectItem>
                  <SelectItem value="hidden">Hidden — don't show</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Hidden profiles aren't shown in search or visible to other members.
              </p>
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Camera className="h-4 w-4 text-muted-foreground" /> Photo visibility
              </Label>
              <Select
                value={photoVis ?? undefined}
                onValueChange={(v) => {
                  const next = v as PhotoVis;
                  setPhotoVis(next);
                  visMutation.mutate({ photo_visibility: next });
                }}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="public">Public</SelectItem>
                  <SelectItem value="members_only">Members only</SelectItem>
                  <SelectItem value="on_request">Visible on request</SelectItem>
                  <SelectItem value="hidden">Hidden</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                "On request" requires interested members to ask before they can view your photos.
              </p>
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-muted-foreground" /> Contact (mobile) visibility
              </Label>
              <Select
                value={contactVis ?? undefined}
                onValueChange={(v) => {
                  const next = v as ContactVis;
                  setContactVis(next);
                  visMutation.mutate({ contact_visibility: next });
                }}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="hidden">Hidden (recommended)</SelectItem>
                  <SelectItem value="on_request">Reveal on request</SelectItem>
                  <SelectItem value="matched">Matched members only</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Your mobile number is never shown publicly. Default is hidden.
              </p>
            </div>

            <div className="space-y-2 rounded-lg border border-border/60 p-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="active-toggle" className="flex items-center gap-2">
                  {isActive ? (
                    <Eye className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <EyeOff className="h-4 w-4 text-muted-foreground" />
                  )}
                  Profile is active
                </Label>
                <Switch
                  id="active-toggle"
                  checked={isActive ?? false}
                  onCheckedChange={(checked) => {
                    setIsActive(checked);
                    visMutation.mutate({ is_active: checked });
                  }}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Pause your profile temporarily without deleting it. You can reactivate any time.
              </p>
            </div>
          </div>
        </Card>

        <div className="mt-8 flex justify-center">
          <Button
            variant="ghost"
            onClick={() => signOut().then(() => navigate({ to: "/" }))}
          >
            <LogOut className="mr-2 h-4 w-4" /> Sign out
          </Button>
        </div>
      </section>
    </SiteShell>
  );
}

function ShortcutCard({
  icon: Icon,
  title,
  desc,
  to,
  search,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
  to: "/onboarding" | "/dashboard" | "/me/preferences" | "/me/inbox" | "/me/interests";
  search?: { step?: number };
}) {
  return (
    <Card className="border-border/60 p-5 transition-shadow hover:shadow-soft">
      <Icon className="h-5 w-5 text-primary" />
      <h3 className="mt-3 font-serif text-lg font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
      <Button asChild variant="link" className="mt-2 h-auto p-0 text-primary">
        <Link to={to} search={search}>
          Open <ArrowRight className="ml-1 h-3.5 w-3.5" />
        </Link>
      </Button>
    </Card>
  );
}

function titleCase(v: string | null | undefined): string {
  if (!v) return "—";
  return v
    .split(/[_\s]+/)
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase())
    .join(" ");
}