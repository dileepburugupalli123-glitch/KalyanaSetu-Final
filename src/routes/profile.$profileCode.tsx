import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  Crown,
  EyeOff,
  GraduationCap,
  Heart,
  Home,
  MapPin,
  Phone,
  Ruler,
  Sparkles,
  Star,
  User,
  Lock,
  Users,
  Utensils,
} from "lucide-react";
import { SiteShell } from "@/components/SiteShell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ReportProfileDialog } from "@/components/profile/ReportProfileDialog";
import { InterestActions } from "@/components/profile/InterestActions";
import { PhotoLightbox } from "@/components/profile/PhotoLightbox";
import { LockedField } from "@/components/profile/LockedField";
import { PreferenceMatch } from "@/components/profile/PreferenceMatch";
import { PremiumUpgradeDialog } from "@/components/profile/PremiumUpgradeDialog";
import { supabase } from "@/integrations/supabase/client";
import {
  getCasteName,
  getProfileByCode,
  getProfileContact,
  getProfilePhotosSigned,
  type ProfilePhotoSigned,
  type PublicProfile,
} from "@/lib/profile-detail-helpers";
import { ageFromDob, cmToFtIn } from "@/lib/search-helpers";
import { getMyProfile } from "@/lib/profile-helpers";
import { comparePreferences, hideProfile } from "@/lib/matching-helpers";
import { hasMutualAcceptedInterest } from "@/lib/connections-helpers";
import { formatLastSeen, isOnline } from "@/lib/presence-helpers";
import { getProfilesYouMayLike } from "@/lib/recommendations-helpers";

export const Route = createFileRoute("/profile/$profileCode")({
  head: ({ params }) => ({
    meta: [
      { title: `${params.profileCode} — KalyanaSetu profile` },
      {
        name: "description",
        content: `View ${params.profileCode}'s verified bio-data on KalyanaSetu — a trusted matrimony platform for Indian families.`,
      },
      { property: "og:title", content: `${params.profileCode} — KalyanaSetu` },
      {
        property: "og:description",
        content: "A verified profile on KalyanaSetu, India's trusted matrimony platform.",
      },
      { property: "og:type", content: "profile" },
    ],
  }),
  component: ProfileDetailPage,
});

function ProfileDetailPage() {
  const { profileCode } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setCurrentUserId(data.user?.id ?? null));
  }, []);

  const profileQ = useQuery({
    queryKey: ["profile-detail", profileCode],
    queryFn: () => getProfileByCode(profileCode),
  });
  const profile = profileQ.data;

  const photosQ = useQuery({
    queryKey: ["profile-photos", profile?.id],
    queryFn: () => getProfilePhotosSigned(profile!.id!),
    enabled: !!profile?.id,
  });

  const casteQ = useQuery({
    queryKey: ["caste-name", profile?.caste_id],
    queryFn: () => getCasteName(profile?.caste_id ?? null),
    enabled: !!profile?.caste_id,
  });

  // My profile (used for preference matching + paid-status check)
  const myProfileQ = useQuery({
    queryKey: ["my-profile"],
    queryFn: getMyProfile,
    enabled: !!currentUserId,
  });

  // Compare viewer ↔ this profile's preferences
  const matchQ = useQuery({
    queryKey: ["preference-match", profile?.id],
    queryFn: () =>
      comparePreferences(myProfileQ.data as PublicProfile | null, profile!.id!),
    enabled: !!profile?.id && !!myProfileQ.data,
  });

  // Mutual-accepted gate
  const mutualQ = useQuery({
    queryKey: ["mutual-accepted", profile?.id],
    queryFn: () => hasMutualAcceptedInterest(profile!.id!),
    enabled: !!profile?.id && !!currentUserId,
  });

  const isOwner = !!(currentUserId && profile?.user_id === currentUserId);
  const iAmPaid = !!myProfileQ.data?.is_paid_member;
  const unlockedContact = isOwner || (iAmPaid && !!mutualQ.data);

  // Contact info — only fetched when unlocked
  const contactQ = useQuery({
    queryKey: ["profile-contact", profile?.id],
    queryFn: () => getProfileContact(profile!.id!),
    enabled: !!profile?.id && unlockedContact,
  });

  const hideMut = useMutation({
    mutationFn: () => hideProfile(profile!.id!),
    onSuccess: () => {
      toast.success("Profile hidden from your search");
      qc.invalidateQueries({ queryKey: ["search-profiles"] });
      navigate({ to: "/search", search: { page: 1 } as never });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not hide"),
  });

  if (profileQ.isLoading) {
    return (
      <SiteShell>
        <div className="container mx-auto max-w-5xl px-4 py-10 space-y-6">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-72 w-full rounded-2xl" />
          <Skeleton className="h-48 w-full rounded-2xl" />
        </div>
      </SiteShell>
    );
  }

  if (!profile || !profile.id) {
    return <NotFound />;
  }

  const age = ageFromDob(profile.dob);
  const ht = cmToFtIn(profile.height_cm);

  const handleLockedClick = () => {
    if (isOwner) return;
    if (!iAmPaid) {
      setUpgradeModalOpen(true);
      return;
    }
    if (!mutualQ.data) {
      toast.info("Mutual Interest Required", {
        description: "Send an interest and wait for them to accept to unlock these details.",
      });
    }
  };

  return (
    <SiteShell>
      <section className="container mx-auto max-w-6xl px-4 py-8">
        <Link
          to="/search"
          search={{ page: 1 }}
          className="inline-flex items-center text-sm text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="mr-1 h-4 w-4" /> Back to search
        </Link>

        <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_280px]">
        {/* Header card */}
          <div className="min-w-0">
        <Card className="mt-4 overflow-hidden border-border/60">
          <div className="grid gap-0 md:grid-cols-[280px_1fr]">
            <PhotoGallery
              photos={photosQ.data ?? []}
              loading={photosQ.isLoading}
              fallbackName={profile.full_name ?? profile.profile_code ?? "?"}
              onOpen={(i) => {
                setLightboxIndex(i);
                setLightboxOpen(true);
              }}
            />
            <div className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-gold">
                    {profile.profile_code}
                  </p>
                  <h1 className="mt-1 font-serif text-3xl font-semibold leading-tight">
                    {profile.full_name ?? "Member"}
                  </h1>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                    {age != null && <span>{age} yrs</span>}
                    {ht && <><span>·</span><span>{ht}</span></>}
                    {profile.religion && <><span>·</span><span>{profile.religion}</span></>}
                    {casteQ.data && <><span>·</span><span>{casteQ.data}</span></>}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                    {profile.verification_status === "verified" && (
                      <Badge className="gap-1 bg-emerald-600/15 text-emerald-700 hover:bg-emerald-600/20">
                        <BadgeCheck className="h-3.5 w-3.5" /> Verified
                      </Badge>
                    )}
                    {profile.is_paid_member && (
                      <Badge className="gap-1 border-0 bg-gradient-to-r from-amber-500 to-yellow-600 text-white">
                        <Crown className="h-3.5 w-3.5" /> Premium
                      </Badge>
                    )}
                  </div>
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    {isOnline(profile.last_active_at) && (
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    )}
                    {formatLastSeen(profile.last_active_at)}
                  </p>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                <Quick icon={MapPin} label={[profile.city, profile.state, profile.country].filter(Boolean).join(", ") || "—"} />
                <Quick icon={GraduationCap} label={profile.education ?? "—"} />
                <Quick icon={Heart} label={titleCase(profile.marital_status) ?? "—"} />
                <Quick icon={Utensils} label={titleCase(profile.diet) ?? "—"} />
                <Quick icon={Users} label={profile.profile_for ? `For ${titleCase(profile.profile_for)}` : "—"} />
                <Quick icon={Ruler} label={ht ?? "—"} />
              </div>

              {!isOwner && (
                <div className="mt-6 space-y-3">
                  <InterestActions receiverProfileId={profile.id} />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => hideMut.mutate()}
                      disabled={hideMut.isPending}
                    >
                      <EyeOff className="mr-1.5 h-4 w-4" /> Don't show again
                    </Button>
                    <ReportProfileDialog reportedProfileId={profile.id} />
                  </div>
                </div>
              )}
              {isOwner && (
                <div className="mt-6 flex flex-wrap items-center gap-2">
                  <Button asChild variant="outline">
                    <Link to="/onboarding">Edit my profile</Link>
                  </Button>
                </div>
              )}
            </div>
          </div>
        </Card>

        {/* Preference match (only for other users with their own profile + the target's prefs) */}
        {!isOwner && (
          <div className="mt-6">
            <PreferenceMatch
              result={matchQ.data ?? null}
              loading={matchQ.isLoading}
              pronoun={
                profile.gender === "female" ? "her" : profile.gender === "male" ? "his" : "their"
              }
            />
          </div>
        )}

        {/* About */}
        {profile.about_me && (
          <Section title="About" icon={User}>
            <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/90">
              {profile.about_me}
            </p>
          </Section>
        )}

        {/* Personal */}
        <Section title="Personal details" icon={CalendarDays}>
          <DetailGrid
            items={[
              ["Age", age != null ? `${age} years` : null],
              ["Height", ht],
              ["Marital status", titleCase(profile.marital_status)],
              ["Physical status", titleCase(profile.physical_status)],
              ["Mother tongue", profile.mother_tongue],
              ["Diet", titleCase(profile.diet)],
              ["Drinking", titleCase(profile.drinking)],
              ["Smoking", titleCase(profile.smoking)],
            ]}
          />
        </Section>

        {/* Religion & community */}
        <Section title="Religion & community" icon={Sparkles}>
          <DetailGrid
            items={[
              ["Religion", profile.religion],
              ["Caste / community", casteQ.data],
              ["Sub-caste", profile.sub_caste],
              ["Gothra", profile.gothra],
            ]}
          />
        </Section>

        {/* Astrology — gated for non-paid viewers */}
        {(profile.star || profile.raasi || profile.kuja_dosham || profile.birth_time) && (
          <Section title="Horoscope" icon={Star}>
            <dl 
              className={`grid gap-x-6 gap-y-3 sm:grid-cols-2 ${!unlockedContact ? "cursor-pointer" : ""}`}
              onClick={!unlockedContact ? handleLockedClick : undefined}
            >
              <LockedField 
                label="Nakshatra (star)" 
                unlocked={unlockedContact} 
                value={profile.star} 
                maskedText="Hidden" 
              />
              <LockedField 
                label="Raasi" 
                unlocked={unlockedContact} 
                value={profile.raasi} 
                maskedText="Hidden" 
              />
              <LockedField 
                label="Kuja dosham" 
                unlocked={unlockedContact} 
                value={titleCase(profile.kuja_dosham)} 
                maskedText="Hidden" 
              />
              <LockedField 
                label="Birth time" 
                unlocked={unlockedContact} 
                value={profile.birth_time} 
                maskedText="••:••" 
              />
              <LockedField 
                label="Birth place" 
                unlocked={unlockedContact} 
                value={[profile.birth_city, profile.birth_state, profile.birth_country].filter(Boolean).join(", ")} 
                maskedText="Hidden" 
              />
              <LockedField 
                label="Chart style" 
                unlocked={unlockedContact} 
                value={titleCase(profile.chart_style)} 
                maskedText="Hidden" 
              />
            </dl>
          </Section>
        )}

        {/* Contact — fully gated: must be paid AND have mutual accepted interest */}
        <Section title="Contact details" icon={Phone}>
          <dl 
            className={`grid gap-x-6 gap-y-3 sm:grid-cols-2 ${!unlockedContact ? "cursor-pointer" : ""}`}
            onClick={handleLockedClick}
          >
            <LockedField
              label="Mobile number"
              unlocked={unlockedContact}
              value={
                contactQ.data
                  ? `${contactQ.data.mobile_country_code ?? ""} ${contactQ.data.mobile_number ?? ""}`.trim()
                  : contactQ.isLoading ? "Loading..." : "—"
              }
              maskedText="+•• •••••XXXXX"
            />
            <LockedField
              label="Status"
              unlocked={unlockedContact}
              value={isOwner ? "Visible to mutual matches" : "Available — direct contact unlocked"}
              maskedText={
                iAmPaid
                  ? "Send & accept interest to unlock"
                  : "Premium members only"
              }
            />
          </dl>
        </Section>

        {/* Education & career */}
        <Section title="Education & career" icon={GraduationCap}>
          <dl 
            className={`grid gap-x-6 gap-y-3 sm:grid-cols-2 ${!unlockedContact ? "cursor-pointer" : ""}`}
            onClick={!unlockedContact ? handleLockedClick : undefined}
          >
            <div className="flex flex-col">
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">Education</dt>
              <dd className="mt-0.5 text-sm font-medium text-foreground">{profile.education || "—"}</dd>
            </div>
            <div className="flex flex-col">
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">Profession</dt>
              <dd className="mt-0.5 text-sm font-medium text-foreground">{profile.profession || "—"}</dd>
            </div>
            <LockedField label="Employer" unlocked={unlockedContact} value={profile.employer} maskedText="Premium Feature" />
            <LockedField label="Annual income" unlocked={unlockedContact} value={profile.annual_income} maskedText="Premium Feature" />
          </dl>
        </Section>

        {/* Family */}
        <Section title="Family" icon={Home}>
          <DetailGrid
            items={[
              ["Family type", titleCase(profile.family_type)],
              ["Family status", profile.family_status],
              ["Father's occupation", profile.father_occupation],
              ["Mother's occupation", profile.mother_occupation],
              ["Siblings", profile.siblings],
            ]}
          />
        </Section>

        {/* Location */}
        <Section title="Location" icon={MapPin}>
          <DetailGrid
            items={[
              ["City", profile.city],
              ["State", profile.state],
              ["Country", profile.country],
            ]}
          />
        </Section>
          </div>

          {/* Sidebar */}
          <aside className="space-y-4">
            {!iAmPaid && (
              <Card className="border-gold/40 bg-gradient-to-br from-primary/8 via-card to-gold/5 p-5 shadow-gold">
                <div className="flex items-center gap-2">
                  <Crown className="h-5 w-5 text-gold" />
                  <h3 className="font-serif text-base font-semibold">Upgrade to Premium</h3>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  Unlock contact details, full horoscope &amp; direct messaging.
                </p>
                <Button asChild size="sm" className="mt-3 w-full bg-gradient-brand text-primary-foreground">
                  <Link to="/upgrade">See plans</Link>
                </Button>
              </Card>
            )}
            <SimilarProfilesSidebar excludeId={profile.id} />
          </aside>
        </div>
      </section>

      <PremiumUpgradeDialog 
        open={upgradeModalOpen} 
        onOpenChange={setUpgradeModalOpen} 
        memberName={profile.full_name}
      />

      <PhotoLightbox
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        photos={photosQ.data ?? []}
        startIndex={lightboxIndex}
        profileCode={profile.profile_code}
        fullName={profile.full_name}
        age={age}
        verified={profile.verification_status === "verified"}
        paid={!!profile.is_paid_member}
      />
    </SiteShell>
  );
}

function NotFound() {
  return (
    <SiteShell>
      <section className="container mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-serif text-3xl font-semibold">Profile not found</h1>
        <p className="mt-3 text-muted-foreground">
          This profile may have been hidden, removed, or is awaiting verification.
        </p>
        <Button asChild className="mt-6 bg-gradient-brand text-primary-foreground">
            <Link to="/search" search={{ page: 1 }}>Browse profiles</Link>
        </Button>
      </section>
    </SiteShell>
  );
}

function PhotoGallery({
  photos,
  loading,
  fallbackName,
  onOpen,
}: {
  photos: ProfilePhotoSigned[];
  loading: boolean;
  fallbackName: string;
  onOpen?: (i: number) => void;
}) {
  const usable = photos.filter((p) => p.signedUrl);
  const [active, setActive] = useState(0);
  const main = usable[active];

  const initials = useMemo(
    () =>
      fallbackName
        .split(/\s+/)
        .slice(0, 2)
        .map((s) => s[0]?.toUpperCase())
        .join("") || "?",
    [fallbackName],
  );

  if (loading) {
    return <Skeleton className="aspect-square w-full md:h-full" />;
  }

  if (usable.length === 0) {
    return (
      <div className="flex aspect-square items-center justify-center bg-gradient-to-br from-primary/10 to-gold/10 md:aspect-auto md:h-full">
        <Avatar className="h-32 w-32">
          <AvatarFallback className="bg-primary/20 text-3xl font-semibold text-primary">
            {initials}
          </AvatarFallback>
        </Avatar>
      </div>
    );
  }

  return (
    <div className="bg-muted/30">
      <button
        type="button"
        onClick={() => onOpen?.(active)}
        className="block aspect-square w-full overflow-hidden md:h-full md:aspect-auto"
        aria-label="Open photo"
      >
        <Avatar className="h-full w-full rounded-none">
          {main?.signedUrl && (
            <AvatarImage
              src={main.signedUrl}
              alt="Profile photo"
              className="h-full w-full cursor-zoom-in object-cover transition-transform hover:scale-[1.02]"
            />
          )}
          <AvatarFallback className="rounded-none bg-primary/20 text-3xl">
            {initials}
          </AvatarFallback>
        </Avatar>
      </button>
      {usable.length > 1 && (
        <div className="flex gap-1.5 overflow-x-auto p-2">
          {usable.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setActive(i)}
              className={`h-12 w-12 shrink-0 overflow-hidden rounded-md border-2 transition-colors ${
                i === active ? "border-primary" : "border-transparent opacity-70"
              }`}
            >
              <img
                src={p.signedUrl ?? ""}
                alt=""
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Section({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <Card className="mt-6 border-border/60 p-6">
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4 text-primary" />
        <h2 className="font-serif text-lg font-semibold">{title}</h2>
      </div>
      <Separator className="my-4" />
      {children}
    </Card>
  );
}

function DetailGrid({ items }: { items: [string, string | null | undefined][] }) {
  const filtered = items.filter(([, v]) => v !== null && v !== undefined && String(v).trim() !== "");
  if (filtered.length === 0) {
    return <p className="text-sm text-muted-foreground">Not provided yet.</p>;
  }
  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
      {filtered.map(([label, value]) => (
        <div key={label} className="flex flex-col">
          <dt className="text-xs uppercase tracking-wide text-muted-foreground">
            {label}
          </dt>
          <dd className="mt-0.5 text-sm font-medium text-foreground">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Quick({
  icon: Icon,
  label,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <div className="flex items-center gap-2 text-sm text-foreground/90">
      <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
      <span className="truncate">{label}</span>
    </div>
  );
}

function titleCase(v: string | null | undefined): string | null {
  if (!v) return null;
  return v
    .split(/[_\s]+/)
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase())
    .join(" ");
}

function SimilarProfilesSidebar({ excludeId }: { excludeId: string }) {
  const q = useQuery({
    queryKey: ["similar-profiles", excludeId],
    queryFn: () => getProfilesYouMayLike(8),
    staleTime: 5 * 60 * 1000,
  });
  const items = (q.data ?? []).filter((p) => p.id !== excludeId).slice(0, 5);
  if (q.isLoading) {
    return (
      <Card className="p-4">
        <h3 className="font-serif text-sm font-semibold mb-3">Similar Profiles</h3>
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      </Card>
    );
  }
  if (items.length === 0) return null;
  return (
    <Card className="p-4">
      <h3 className="font-serif text-sm font-semibold mb-3">Similar Profiles</h3>
      <ul className="space-y-3">
        {items.map((p) => {
          const a = ageFromDob(p.dob);
          return (
            <li key={p.id}>
              <Link
                to="/profile/$profileCode"
                params={{ profileCode: p.profile_code ?? "" }}
                className="flex items-center gap-3 rounded-md p-2 hover:bg-muted/50 transition"
              >
                <Avatar className="h-10 w-10">
                  <AvatarFallback>{(p.full_name ?? "?").charAt(0)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{p.full_name ?? "—"}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {[a ? `${a} yrs` : null, p.city].filter(Boolean).join(" • ")}
                  </p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
