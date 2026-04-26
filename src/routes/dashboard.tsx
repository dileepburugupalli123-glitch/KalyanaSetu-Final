import { useEffect, useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Camera,
  BadgeCheck,
  Star as StarIcon,
  ArrowRight,
  Sparkles,
  Crown,
  Phone,
  MessageCircle,
  Heart,
  Inbox as InboxIcon,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { SiteShell } from "@/components/SiteShell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ProfileCarousel } from "@/components/profile/ProfileCarousel";
import { NewProfilesBanner } from "@/components/profile/NewProfilesBanner";
import { ReferralCard } from "@/components/profile/ReferralCard";
import { getMyProfile } from "@/lib/profile-helpers";
import { requireAuth } from "@/lib/route-guards";
import { comparePreferences } from "@/lib/matching-helpers";
import {
  getDailyRecommendations,
  getProfilesYouMayLike,
  countMyPhotos,
  getPersonalizedMatches, // New import
} from "@/lib/recommendations-helpers";
import type { PublicProfile } from "@/lib/profile-detail-helpers";
import { getFallbackProfiles } from "@/lib/discovery-helpers";
import { trackEvent } from "@/lib/analytics";

export const Route = createFileRoute("/dashboard")({
  beforeLoad: () => requireAuth("/dashboard"),
  head: () => ({
    meta: [
      { title: "Dashboard — KalyanaSetu" },
      { name: "description", content: "Your KalyanaSetu dashboard." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  const { user, loading } = useAuth();

  const profileQ = useQuery({
    queryKey: ["my-profile"],
    queryFn: getMyProfile,
    enabled: !!user,
  });

  const myProfileQ = useQuery({ // Fetch current user's profile for compatibility score
    queryKey: ["my-profile-for-match-algo"],
    queryFn: getMyProfile,
    enabled: !!user,
    staleTime: Infinity, // This profile data is relatively static for scoring
  });

  const recommendationsQ = useQuery({
    queryKey: ["daily-recommendations"],
    queryFn: () => getPersonalizedMatches(8), // Use personalized matches
    enabled: !!user && profileQ.data?.verification_status === "verified",
    staleTime: 1000 * 60 * 30,
  });

  const youMayLikeQ = useQuery({
    queryKey: ["profiles-you-may-like"],
    queryFn: () => getProfilesYouMayLike(12),
    enabled: !!user,
    // We will calculate compatibility for these if no perfect matches are found
    staleTime: 1000 * 60 * 5,
  });

  const photoCountQ = useQuery({
    queryKey: ["my-photo-count"],
    queryFn: countMyPhotos,
    enabled: !!user,
  });

  const fallbackQ = useQuery({
    queryKey: ["fallback-profiles"],
    queryFn: () => getFallbackProfiles(5),
    enabled: !!user,
    // These are general fallbacks, not necessarily preference-based
    staleTime: 1000 * 60 * 5,
  });

  // First-login engagement: track dashboard view + match count
  useEffect(() => {
    if (!user) return;
    const count = (youMayLikeQ.data?.length ?? 0);
    if (count > 0) {
      trackEvent("match_viewed", { count, surface: "dashboard" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, youMayLikeQ.data?.length]);

  if (loading || !user) {
    return (
      <SiteShell>
        <div className="container mx-auto px-4 py-20 text-center text-muted-foreground">
          Loading…
        </div>
      </SiteShell>
    );
  }

  const profile = profileQ.data;
  const pct = profile?.profile_complete_pct ?? 0;
  const verification = profile?.verification_status ?? "pending";
  const hasPhoto = (photoCountQ.data ?? 0) > 0;
  const hasHoroscope = !!(profile?.star || profile?.raasi || profile?.birth_time);
  const isPaid = !!profile?.is_paid_member;

  // Determine which profiles to show for "Matches for You"
  const matchesForYou = useMemo(() => {
    return (recommendationsQ.data ?? []).map((p) => ({
      ...p,
      compatibility_score: 100,
    }));
  }, [recommendationsQ.data]);

  const showBroadenSearch = !recommendationsQ.isLoading && matchesForYou.length === 0;

  const broadenedMatchesQ = useQuery({
    queryKey: ["broadened-matches", youMayLikeQ.data?.length],
    queryFn: async () => {
      if (!youMayLikeQ.data || !myProfileQ.data) return [];
      const scored = await Promise.all(
        youMayLikeQ.data.map(async (p) => {
          const matchResult = await comparePreferences(myProfileQ.data as any, p.id!);
          const score = matchResult ? Math.round((matchResult.matched / matchResult.total) * 100) : 0;
          return { ...p, compatibility_score: score };
        })
      );
      return scored.sort((a, b) => (b.compatibility_score || 0) - (a.compatibility_score || 0));
    },
    enabled: showBroadenSearch && !!youMayLikeQ.data && !!myProfileQ.data,
    staleTime: 1000 * 60 * 10,
  });

  // Combine recommendations with fallback profiles if recommendations are empty
  const finalRecommendations = matchesForYou.length > 0 ? matchesForYou : (broadenedMatchesQ.data ?? []);
  const recommendationsLoading =
    recommendationsQ.isLoading || (showBroadenSearch && (youMayLikeQ.isLoading || broadenedMatchesQ.isLoading));

  return (
    <SiteShell>
      <section className="container mx-auto max-w-6xl px-4 py-8">
        {/* Welcome strip */}
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-gold">Welcome back</p>
            <h1 className="mt-1 font-serif text-3xl font-semibold text-foreground md:text-4xl">
              {profile?.full_name || user.user_metadata?.full_name || "Member"}
            </h1>
            {profile?.profile_code && (
              <p className="text-sm text-muted-foreground">
                Profile ID: <span className="font-medium text-foreground">{profile.profile_code}</span>
                {!isPaid && <span className="ml-2 text-muted-foreground">· Free member</span>}
                {isPaid && (
                  <span className="ml-2 inline-flex items-center gap-1 text-amber-600">
                    <Crown className="h-3.5 w-3.5" /> Premium
                  </span>
                )}
              </p>
            )}
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/onboarding">Edit my profile</Link>
          </Button>
        </div>

        {/* New profiles indicator + first-login hook */}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <NewProfilesBanner />
          {(youMayLikeQ.data?.length ?? 0) > 0 && (
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700">
              <Sparkles className="h-3 w-3" />
              We found {youMayLikeQ.data!.length}+ matches for you
            </span>
          )}
        </div>

        {/* Complete Your Profile */}
        <Card className="mt-6 border-emerald-500/30 bg-gradient-to-br from-emerald-500/5 via-card to-card p-5 shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-lg font-semibold text-foreground">
                Complete Your Profile
              </h2>
              <p className="text-sm text-muted-foreground">
                Profile completeness score{" "}
                <span className="font-semibold text-foreground">{pct}%</span>
              </p>
            </div>
            <Button asChild size="sm" variant="ghost" className="text-primary">
              <Link to="/onboarding">
                Continue onboarding <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          </div>
          <Progress value={pct} className="mt-3 h-1.5" />

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <CompleteAction
              icon={Camera}
              label={hasPhoto ? "Photos added" : "Add Photo(s)"}
              done={hasPhoto}
              to="/onboarding"
              search={{ step: 7 }}
            />
            <CompleteAction
              icon={BadgeCheck}
              label={
                verification === "verified"
                  ? "Profile verified"
                  : "Verify Profile"
              }
              done={verification === "verified"}
              to="/onboarding"
            />
            <CompleteAction
              icon={StarIcon}
              label={hasHoroscope ? "Horoscope added" : "Add Horoscope"}
              done={hasHoroscope}
              to="/onboarding"
              search={{ step: 4 }}
            />
          </div>
        </Card>

        {/* Daily Recommendations */}
        <ProfileCarousel
          title="Matches for You"
          subtitle={
            showBroadenSearch
              ? "No perfect matches found. Broaden your search with these compatible profiles."
              : "Hand-picked matches based on your partner preferences."
          }
          profiles={finalRecommendations}
          loading={recommendationsLoading}
          fallbackProfiles={[]} // Fallback handled by broadenedMatches logic
          emptyText={
            verification !== "verified"
              ? "Matches for you unlock once your profile is verified."
              : (profile?.profile_complete_pct ?? 0) < 100
                ? "Complete your profile and set partner preferences to see matches here."
                : "No matches found with your current preferences. Try broadening your search criteria."
          }
          // Pass a flag to indicate if these are "broadened" matches
          isBroadenedSearch={showBroadenSearch}
        />

        {/* All Matches preview link */}
        <div className="mt-8 flex items-center justify-between">
          <h2 className="font-serif text-2xl font-semibold text-foreground">
            All Matches
          </h2>
          <Button asChild variant="ghost" size="sm">
            <Link to="/search" search={{ page: 1 }}>
              View all <ArrowRight className="ml-1 h-4 w-4" />
            </Link>
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          Members matching your partner preferences.
        </p>
        <ProfileCarousel
          title=""
          subtitle=""
          profiles={(youMayLikeQ.data ?? []).slice(0, 8)}
          loading={youMayLikeQ.isLoading}
          fallbackProfiles={fallbackQ.data ?? []}
          emptyText="Set your preferences to see matches here."
        />

        {/* Profiles you may like */}
        <ProfileCarousel
          title="Profiles You May Like"
          subtitle="Fresh, recently-active members across our community."
          profiles={youMayLikeQ.data ?? []}
          loading={youMayLikeQ.isLoading}
          fallbackProfiles={fallbackQ.data ?? []}
          emptyText="Check back soon — new members join every day."
        />

        {/* Invite friends */}
        <ReferralCard />

        {/* Become a Paid Member */}
        {!isPaid && (
          <Card className="mt-10 overflow-hidden border-gold/40 bg-gradient-to-br from-primary/8 via-card to-gold/5 p-6 shadow-gold md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-6">
              <div className="max-w-xl">
                <span className="inline-flex items-center gap-2 rounded-full bg-gold/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-gold">
                  <Sparkles className="h-3 w-3" /> Special offer
                </span>
                <h3 className="mt-3 font-serif text-2xl font-semibold text-foreground md:text-3xl">
                  Become a Paid Member
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Get up to <strong className="text-primary">54% OFF</strong> on premium membership.
                </p>
                <ul className="mt-4 grid gap-2 text-sm text-foreground/80 sm:grid-cols-2">
                  <li className="flex items-center gap-2"><Phone className="h-4 w-4 text-gold" /> Call & WhatsApp matches</li>
                  <li className="flex items-center gap-2"><MessageCircle className="h-4 w-4 text-gold" /> Unlimited messages</li>
                  <li className="flex items-center gap-2"><Heart className="h-4 w-4 text-gold" /> Higher chances of response</li>
                  <li className="flex items-center gap-2"><StarIcon className="h-4 w-4 text-gold" /> View &amp; match horoscopes</li>
                </ul>
              </div>
              <Button asChild size="lg" className="bg-gradient-brand text-primary-foreground shadow-elegant">
                <Link to="/upgrade">See membership plans</Link>
              </Button>
            </div>
          </Card>
        )}
      </section>
    </SiteShell>
  );
}

function CompleteAction({
  icon: Icon,
  label,
  done,
  to,
  search,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  done: boolean;
  to: "/me" | "/onboarding";
  search?: { step?: number };
}) {
  return (
    <Link
      to={to}
      search={search}
      className={`group flex items-center gap-3 rounded-xl border p-3 transition-all hover:-translate-y-0.5 hover:shadow-soft ${
        done
          ? "border-emerald-500/40 bg-emerald-500/5"
          : "border-border/60 bg-card"
      }`}
    >
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
          done ? "bg-emerald-500/15 text-emerald-600" : "bg-primary/10 text-primary"
        }`}
      >
        {done ? <BadgeCheck className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-foreground group-hover:text-primary">
          {label}
        </p>
        <p className="text-xs text-muted-foreground">
          {done ? "Done" : "Tap to add"}
        </p>
      </div>
    </Link>
  );
}
