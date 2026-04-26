import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { SiteShell } from "@/components/SiteShell";
import { StepShell } from "@/components/onboarding/StepShell";
import { Field } from "@/components/onboarding/Field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check, ArrowRight } from "lucide-react";
import { PhotoManager } from "@/components/PhotoManager";
import { supabase } from "@/integrations/supabase/client";
import { HEIGHT_OPTIONS } from "@/lib/height-utils";
import {
  getMyProfile,
  updateMyProfile,
  ONBOARDING_TOTAL_STEPS,
  type OnboardingStep,
} from "@/lib/profile-helpers";

import { requireAuth } from "@/lib/route-guards";

export const Route = createFileRoute("/onboarding")({
  beforeLoad: () => requireAuth("/onboarding"),
  validateSearch: (search: Record<string, unknown>) => {
    const raw = Number(search.step);
    const step = Number.isFinite(raw) && raw >= 1 && raw <= ONBOARDING_TOTAL_STEPS + 1 ? raw : undefined;
    return { step } as { step?: number };
  },
  head: () => ({
    meta: [
      { title: "Complete your profile — KalyanaSetu" },
      { name: "description", content: "Set up your KalyanaSetu matrimony profile in 6 short steps." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OnboardingPage,
});

const RELIGIONS = ["Hindu", "Muslim", "Christian", "Sikh", "Jain", "Buddhist", "Parsi", "Other"];
const LANGUAGES = [
  "Telugu", "Tamil", "Kannada", "Malayalam", "Hindi", "Marathi", "Gujarati",
  "Bengali", "Punjabi", "Odia", "Urdu", "English", "Other",
];
const EDUCATIONS = [
  "High School", "Diploma", "Bachelor's", "Master's", "MBA", "PhD", "MBBS / Medical",
  "B.Tech / B.E.", "M.Tech / M.E.", "CA / CS / CFA", "Other",
];
const INCOMES = [
  "Below ₹3 LPA", "₹3–6 LPA", "₹6–10 LPA", "₹10–15 LPA", "₹15–25 LPA", "₹25–50 LPA", "₹50 LPA+", "Prefer not to say",
];

function OnboardingPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [step, setStep] = useState<OnboardingStep>(1);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Record<string, unknown>>({});

  useEffect(() => {
    if (!authLoading && !user) {
      navigate({ to: "/auth", search: { mode: "signin", redirect: "/onboarding" } });
    }
  }, [authLoading, user, navigate]);

  const profileQ = useQuery({
    queryKey: ["my-profile"],
    queryFn: getMyProfile,
    enabled: !!user,
  });

  const castesQ = useQuery({
    queryKey: ["castes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("castes")
        .select("id, name, religion")
        .eq("is_approved", true)
        .order("name");
      if (error) throw error;
      return data ?? [];
    },
  });

  const countriesQ = useQuery({
    queryKey: ["countries"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("countries")
        .select("code, name, dial_code, sort_order")
        .order("sort_order");
      if (error) throw error;
      return data ?? [];
    },
  });

  const selectedCountryCode = (form.country as string) ?? "";
  const statesQ = useQuery({
    queryKey: ["states", selectedCountryCode],
    queryFn: async () => {
      if (!selectedCountryCode) return [];
      const { data, error } = await supabase
        .from("states")
        .select("id, name")
        .eq("country_code", selectedCountryCode)
        .order("name");
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!selectedCountryCode,
  });

  const selectedStateId = (form.state as string) ?? "";
  const citiesQ = useQuery({
    queryKey: ["cities", selectedStateId],
    queryFn: async () => {
      if (!selectedStateId) return [];
      const { data, error } = await supabase
        .from("cities")
        .select("id, name")
        .eq("state_id", selectedStateId)
        .order("name");
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!selectedStateId,
  });

  // Birth location lookups (separate cascading set)
  const birthCountry = (form.birth_country as string) ?? "";
  const birthStatesQ = useQuery({
    queryKey: ["b-states", birthCountry],
    queryFn: async () => {
      if (!birthCountry) return [];
      const { data, error } = await supabase
        .from("states").select("id, name").eq("country_code", birthCountry).order("name");
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!birthCountry,
  });
  const birthState = (form.birth_state as string) ?? "";
  const birthCitiesQ = useQuery({
    queryKey: ["b-cities", birthState],
    queryFn: async () => {
      if (!birthState) return [];
      const { data, error } = await supabase
        .from("cities").select("id, name").eq("state_id", birthState).order("name");
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!birthState,
  });

  const nakshatrasQ = useQuery({
    queryKey: ["nakshatras"],
    queryFn: async () => {
      const { data, error } = await supabase.from("nakshatras").select("name").order("sort_order");
      if (error) throw error;
      return data ?? [];
    },
  });
  const raasisQ = useQuery({
    queryKey: ["raasis"],
    queryFn: async () => {
      const { data, error } = await supabase.from("raasis").select("name").order("sort_order");
      if (error) throw error;
      return data ?? [];
    },
  });

  const searchParams = Route.useSearch();
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    if (profileQ.data && !hydrated) {
      setForm(profileQ.data as Record<string, unknown>);
      const requested = searchParams.step;
      const s = requested ?? ((profileQ.data.onboarding_step ?? 1) as number);
      const clamped = Math.min(Math.max(s, 1), ONBOARDING_TOTAL_STEPS + 1);
      setStep(clamped as OnboardingStep);
      setHydrated(true);
    }
  }, [profileQ.data, hydrated, searchParams.step]);

  const update = (k: string, v: unknown) => setForm((f) => ({ ...f, [k]: v }));

  const isHindu = (form.religion as string) === "Hindu";

  const saveAndContinue = async () => {
    setSaving(true);
    try {
      const patch = pickStepPatch(step, form);
      const nextStep = Math.min(step + 1, ONBOARDING_TOTAL_STEPS + 1);
      await updateMyProfile({ ...patch, onboarding_step: nextStep });
      qc.invalidateQueries({ queryKey: ["my-profile"] });
      if (step < ONBOARDING_TOTAL_STEPS) {
        setStep((step + 1) as OnboardingStep);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        setStep((ONBOARDING_TOTAL_STEPS + 1) as unknown as OnboardingStep);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save");
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || !user || profileQ.isLoading || !profileQ.data) {
    return (
      <SiteShell>
        <div className="container mx-auto px-4 py-20 text-center text-muted-foreground">
          Loading…
        </div>
      </SiteShell>
    );
  }

  const profile = profileQ.data;

  return (
    <SiteShell>
      <section className="container mx-auto px-4 py-10 md:py-16">
        <div className="mx-auto mb-8 max-w-3xl text-center">
          <h1 className="font-serif text-4xl font-semibold text-foreground md:text-5xl">
            Build your KalyanaSetu profile
          </h1>
          <p className="mt-3 text-muted-foreground">
            Six short steps. Save anytime — pick up later from your dashboard.
          </p>
        </div>

        {step <= ONBOARDING_TOTAL_STEPS ? (
          <StepShell
            step={step}
            onBack={step > 1 ? () => setStep((step - 1) as OnboardingStep) : undefined}
            onNext={saveAndContinue}
            saving={saving}
            isLast={step === ONBOARDING_TOTAL_STEPS}
            nextDisabled={!isStepValid(step, form)}
          >
            {step === 1 && (
              <>
                <Field label="Full name" required>
                  <Input
                    value={(form.full_name as string) ?? ""}
                    onChange={(e) => update("full_name", e.target.value)}
                    placeholder="As on official documents"
                  />
                </Field>
                <div className="grid gap-5 md:grid-cols-2">
                  <Field label="Gender" required>
                    <Select
                      value={(form.gender as string) ?? ""}
                      onValueChange={(v) => update("gender", v)}
                    >
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="Date of birth" required>
                    <Input
                      type="date"
                      value={(form.dob as string) ?? ""}
                      onChange={(e) => update("dob", e.target.value)}
                      max={new Date(Date.now() - 18 * 365 * 24 * 3600 * 1000).toISOString().slice(0, 10)}
                    />
                  </Field>
                </div>
                <div className="grid gap-5 md:grid-cols-2">
                  <Field label="Height" required>
                    <Select
                      value={form.height_cm ? String(form.height_cm) : ""}
                      onValueChange={(v) => update("height_cm", parseInt(v))}
                    >
                      <SelectTrigger><SelectValue placeholder="Feet / Inches" /></SelectTrigger>
                      <SelectContent className="max-h-72">
                        {HEIGHT_OPTIONS.map((h) => (
                          <SelectItem key={h.cm} value={String(h.cm)}>{h.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="Marital status" required>
                    <Select
                      value={(form.marital_status as string) ?? ""}
                      onValueChange={(v) => update("marital_status", v)}
                    >
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="never_married">Never married</SelectItem>
                        <SelectItem value="divorced">Divorced</SelectItem>
                        <SelectItem value="widowed">Widowed</SelectItem>
                        <SelectItem value="awaiting_divorce">Awaiting divorce</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                </div>
                <Field label="Physical status" required>
                  <Select
                    value={(form.physical_status as string) ?? "normal"}
                    onValueChange={(v) => update("physical_status", v)}
                  >
                    <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="normal">Normal</SelectItem>
                      <SelectItem value="physically_challenged">Physically Challenged</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </>
            )}

            {step === 2 && (
              <>
                <Field label="Country living in" required>
                  <Select
                    value={(form.country as string) ?? ""}
                    onValueChange={(v) => {
                      update("country", v);
                      update("state", "");
                      update("city", "");
                    }}
                  >
                    <SelectTrigger><SelectValue placeholder="Select country" /></SelectTrigger>
                    <SelectContent>
                      {(countriesQ.data ?? []).map((c) => (
                        <SelectItem key={c.code} value={c.code}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Residing state" required>
                  <Select
                    value={(form.state as string) ?? ""}
                    onValueChange={(v) => {
                      update("state", v);
                      update("city", "");
                    }}
                    disabled={!selectedCountryCode}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={selectedCountryCode ? "Select state" : "Select country first"} />
                    </SelectTrigger>
                    <SelectContent className="max-h-72">
                      {(statesQ.data ?? []).map((s) => (
                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Residing city" required>
                  <Select
                    value={(form.city as string) ?? ""}
                    onValueChange={(v) => update("city", v)}
                    disabled={!selectedStateId}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={selectedStateId ? "Select city" : "Select state first"} />
                    </SelectTrigger>
                    <SelectContent className="max-h-72">
                      {(citiesQ.data ?? []).map((c) => (
                        <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              </>
            )}

            {step === 3 && (
              <>
                <Field label="Religion" required>
                  <Select
                    value={(form.religion as string) ?? ""}
                    onValueChange={(v) => update("religion", v)}
                  >
                    <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>
                      {RELIGIONS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Community / Caste" required hint="Don't see yours? Add it in 'Sub-caste / Gotra'.">
                  <Select
                    value={(form.caste_id as string) ?? ""}
                    onValueChange={(v) => update("caste_id", v)}
                  >
                    <SelectTrigger><SelectValue placeholder={castesQ.isLoading ? "Loading…" : "Select community"} /></SelectTrigger>
                    <SelectContent className="max-h-72">
                      {(castesQ.data ?? [])
                        .filter((c) => !form.religion || c.religion === form.religion)
                        .map((c) => (
                          <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Sub-caste / Gotra (optional)">
                  <Input
                    value={(form.sub_caste as string) ?? ""}
                    onChange={(e) => update("sub_caste", e.target.value)}
                  />
                </Field>
                <Field label="Mother tongue" required>
                  <Select
                    value={(form.mother_tongue as string) ?? ""}
                    onValueChange={(v) => update("mother_tongue", v)}
                  >
                    <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>
                      {LANGUAGES.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </Field>
              </>
            )}

            {step === 4 && (
              <>
                {!isHindu && (
                  <p className="rounded-md border border-gold/30 bg-cream-soft/40 p-3 text-sm text-muted-foreground">
                    Astrological details are most commonly used for Hindu matches. Feel free
                    to skip any field that doesn't apply to you.
                  </p>
                )}
                <div className="grid gap-5 md:grid-cols-2">
                  <Field label="Star (Nakshatra)">
                    <Select value={(form.star as string) ?? ""} onValueChange={(v) => update("star", v)}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent className="max-h-72">
                        {(nakshatrasQ.data ?? []).map((n) => (
                          <SelectItem key={n.name} value={n.name}>{n.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="Raasi (Zodiac)">
                    <Select value={(form.raasi as string) ?? ""} onValueChange={(v) => update("raasi", v)}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent className="max-h-72">
                        {(raasisQ.data ?? []).map((r) => (
                          <SelectItem key={r.name} value={r.name}>{r.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                </div>
                <div className="grid gap-5 md:grid-cols-2">
                  <Field label="Gothra" hint="Optional but recommended">
                    <Input
                      value={(form.gothra as string) ?? ""}
                      onChange={(e) => update("gothra", e.target.value)}
                    />
                  </Field>
                  <Field label="Kuja Dosham (Manglik)">
                    <Select value={(form.kuja_dosham as string) ?? ""} onValueChange={(v) => update("kuja_dosham", v)}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="yes">Yes</SelectItem>
                        <SelectItem value="no">No</SelectItem>
                        <SelectItem value="dont_know">Don't know</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                </div>
                <Field label="Time of birth" hint="Used for horoscope matching">
                  <Input
                    type="time"
                    value={(form.birth_time as string) ?? ""}
                    onChange={(e) => update("birth_time", e.target.value)}
                  />
                </Field>
                <div className="grid gap-5 md:grid-cols-3">
                  <Field label="Country of birth">
                    <Select
                      value={(form.birth_country as string) ?? ""}
                      onValueChange={(v) => {
                        update("birth_country", v);
                        update("birth_state", "");
                        update("birth_city", "");
                      }}
                    >
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        {(countriesQ.data ?? []).map((c) => (
                          <SelectItem key={c.code} value={c.code}>{c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="State of birth">
                    <Select
                      value={(form.birth_state as string) ?? ""}
                      onValueChange={(v) => { update("birth_state", v); update("birth_city", ""); }}
                      disabled={!birthCountry}
                    >
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent className="max-h-72">
                        {(birthStatesQ.data ?? []).map((s) => (
                          <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="City of birth">
                    <Select
                      value={(form.birth_city as string) ?? ""}
                      onValueChange={(v) => update("birth_city", v)}
                      disabled={!birthState}
                    >
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent className="max-h-72">
                        {(birthCitiesQ.data ?? []).map((c) => (
                          <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                </div>
                <Field label="Chart style">
                  <Select
                    value={(form.chart_style as string) ?? "south_indian"}
                    onValueChange={(v) => update("chart_style", v)}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="south_indian">South Indian</SelectItem>
                      <SelectItem value="north_indian">North Indian</SelectItem>
                      <SelectItem value="east_indian">East Indian</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </>
            )}

            {step === 5 && (
              <>
                <div className="grid gap-5 md:grid-cols-2">
                  <Field label="Highest education" required>
                    <Select value={(form.education as string) ?? ""} onValueChange={(v) => update("education", v)}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        {EDUCATIONS.map((e) => <SelectItem key={e} value={e}>{e}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="Profession" required>
                    <Input value={(form.profession as string) ?? ""} onChange={(e) => update("profession", e.target.value)} placeholder="e.g. Software Engineer" />
                  </Field>
                </div>
                <div className="grid gap-5 md:grid-cols-2">
                  <Field label="Employer (optional)">
                    <Input value={(form.employer as string) ?? ""} onChange={(e) => update("employer", e.target.value)} />
                  </Field>
                  <Field label="Annual income">
                    <Select value={(form.annual_income as string) ?? ""} onValueChange={(v) => update("annual_income", v)}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        {INCOMES.map((i) => <SelectItem key={i} value={i}>{i}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </Field>
                </div>
                <div className="grid gap-5 md:grid-cols-2">
                  <Field label="Family type" required>
                    <Select value={(form.family_type as string) ?? ""} onValueChange={(v) => update("family_type", v)}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="nuclear">Nuclear</SelectItem>
                        <SelectItem value="joint">Joint</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="Family status">
                    <Select value={(form.family_status as string) ?? ""} onValueChange={(v) => update("family_status", v)}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="middle_class">Middle class</SelectItem>
                        <SelectItem value="upper_middle_class">Upper middle class</SelectItem>
                        <SelectItem value="affluent">Affluent</SelectItem>
                        <SelectItem value="rich">Rich</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                </div>
                <div className="grid gap-5 md:grid-cols-3">
                  <Field label="Diet" required>
                    <Select value={(form.diet as string) ?? ""} onValueChange={(v) => update("diet", v)}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="vegetarian">Vegetarian</SelectItem>
                        <SelectItem value="non_vegetarian">Non-vegetarian</SelectItem>
                        <SelectItem value="eggetarian">Eggetarian</SelectItem>
                        <SelectItem value="vegan">Vegan</SelectItem>
                        <SelectItem value="jain">Jain</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="Smoking">
                    <Select value={(form.smoking as string) ?? ""} onValueChange={(v) => update("smoking", v)}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="never">Never</SelectItem>
                        <SelectItem value="occasionally">Occasionally</SelectItem>
                        <SelectItem value="regularly">Regularly</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="Drinking">
                    <Select value={(form.drinking as string) ?? ""} onValueChange={(v) => update("drinking", v)}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="never">Never</SelectItem>
                        <SelectItem value="occasionally">Occasionally</SelectItem>
                        <SelectItem value="regularly">Regularly</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                </div>
                <Field label="Father's occupation">
                  <Input value={(form.father_occupation as string) ?? ""} onChange={(e) => update("father_occupation", e.target.value)} />
                </Field>
                <Field label="Mother's occupation">
                  <Input value={(form.mother_occupation as string) ?? ""} onChange={(e) => update("mother_occupation", e.target.value)} />
                </Field>
                <Field label="Siblings">
                  <Input
                    value={(form.siblings as string) ?? ""}
                    onChange={(e) => update("siblings", e.target.value)}
                    placeholder="e.g. 1 elder brother (married)"
                  />
                </Field>
              </>
            )}

            {step === 6 && (
              <>
                <Field label="About me" required hint="A few sentences about you, your values, and what you're looking for.">
                  <Textarea
                    rows={6}
                    value={(form.about_me as string) ?? ""}
                    onChange={(e) => update("about_me", e.target.value)}
                    maxLength={1000}
                    placeholder="Share a bit about your personality, interests, and what matters to you in a partner…"
                  />
                  <p className="mt-1 text-right text-xs text-muted-foreground">
                    {((form.about_me as string) ?? "").length} / 1000
                  </p>
                </Field>
                <div className="rounded-lg border border-gold/30 bg-cream-soft/40 p-4 text-sm text-muted-foreground">
                  After this step, you'll be able to upload photos and your profile
                  goes into our verification queue. You'll be notified within 24 hours.
                </div>
              </>
            )}
          </StepShell>
        ) : (
          <Card className="mx-auto max-w-3xl border-gold/40 bg-card p-8 shadow-gold md:p-12">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-brand text-primary-foreground">
              <Check className="h-6 w-6" />
            </div>
            <h2 className="text-center font-serif text-3xl font-semibold text-foreground">
              Profile details saved
            </h2>
            <p className="mt-2 text-center text-muted-foreground">
              Add a few photos so matches can put a face to your story. They stay
              private until your profile is verified.
            </p>
            <div className="mt-8">
              <PhotoManager profileId={profile.id} />
            </div>
            <div className="mt-10 flex flex-col items-center gap-3">
              <Button asChild className="bg-gradient-brand text-primary-foreground">
                <Link to="/dashboard">
                  Go to dashboard <ArrowRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
              <p className="text-xs text-muted-foreground">
                You can edit photos and details anytime from your dashboard.
              </p>
            </div>
          </Card>
        )}
      </section>
    </SiteShell>
  );
}

function pickStepPatch(step: OnboardingStep, form: Record<string, unknown>) {
  const keysByStep: Record<OnboardingStep, string[]> = {
    1: ["full_name", "gender", "dob", "height_cm", "marital_status", "physical_status"],
    2: ["country", "state", "city"],
    3: ["religion", "caste_id", "sub_caste", "mother_tongue"],
    4: ["star", "raasi", "gothra", "kuja_dosham", "birth_time", "birth_country", "birth_state", "birth_city", "chart_style"],
    5: ["education", "profession", "employer", "annual_income", "family_type", "family_status", "father_occupation", "mother_occupation", "siblings", "diet", "smoking", "drinking"],
    6: ["about_me"],
  };
  const out: Record<string, unknown> = {};
  for (const k of keysByStep[step]) {
    if (form[k] !== undefined) out[k] = form[k] === "" ? null : form[k];
  }
  return out;
}

function isStepValid(step: OnboardingStep, form: Record<string, unknown>): boolean {
  const required: Record<OnboardingStep, string[]> = {
    1: ["full_name", "gender", "dob", "height_cm", "marital_status", "physical_status"],
    2: ["country", "state", "city"],
    3: ["religion", "caste_id", "mother_tongue"],
    4: [],
    5: ["education", "profession", "family_type", "diet"],
    6: ["about_me"],
  };
  return required[step].every((k) => {
    const v = form[k];
    return v !== null && v !== undefined && String(v).trim() !== "";
  });
}
