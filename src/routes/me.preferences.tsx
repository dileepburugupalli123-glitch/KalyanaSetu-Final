import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Save, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { SiteShell } from "@/components/SiteShell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ChipMultiSelect } from "@/components/preferences/ChipMultiSelect";
import { CasteMultiSelect } from "@/components/preferences/CasteMultiSelect";
import { supabase } from "@/integrations/supabase/client";
import { requireAuth } from "@/lib/route-guards";
import {
  getMyPreferences,
  updateMyPreferences,
} from "@/lib/preferences-helpers";
import { HEIGHT_OPTIONS } from "@/lib/height-utils";
import type { Database } from "@/integrations/supabase/types";

export const Route = createFileRoute("/me/preferences")({
  beforeLoad: () => requireAuth("/me/preferences"),
  head: () => ({
    meta: [
      { title: "Partner preferences — KalyanaSetu" },
      { name: "description", content: "Tell us what you're looking for in a life partner." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: PreferencesPage,
});

type MaritalStatus = Database["public"]["Enums"]["marital_status_type"];
type DietType = Database["public"]["Enums"]["diet_type"];
type PhysicalStatus = Database["public"]["Enums"]["physical_status_type"];

const RELIGIONS = ["Hindu", "Muslim", "Christian", "Sikh", "Jain", "Buddhist", "Parsi", "Other"];
const LANGUAGES = [
  "Telugu", "Tamil", "Kannada", "Malayalam", "Hindi", "Marathi", "Gujarati",
  "Bengali", "Punjabi", "Odia", "Urdu", "English", "Other",
];
const EDUCATIONS = [
  "High School", "Diploma", "Bachelor's", "Master's", "MBA", "PhD", "MBBS / Medical",
  "B.Tech / B.E.", "M.Tech / M.E.", "CA / CS / CFA", "Other",
];

const MARITAL_OPTIONS: { value: MaritalStatus; label: string }[] = [
  { value: "never_married", label: "Never married" },
  { value: "divorced", label: "Divorced" },
  { value: "widowed", label: "Widowed" },
  { value: "awaiting_divorce", label: "Awaiting divorce" },
];

const PHYSICAL_OPTIONS: { value: PhysicalStatus; label: string }[] = [
  { value: "normal", label: "Normal" },
  { value: "physically_challenged", label: "Physically challenged" },
];

const DIETS: { value: DietType; label: string }[] = [
  { value: "vegetarian", label: "Vegetarian" },
  { value: "non_vegetarian", label: "Non-vegetarian" },
  { value: "eggetarian", label: "Eggetarian" },
  { value: "vegan", label: "Vegan" },
  { value: "jain", label: "Jain" },
];

const AGE_MIN_DEFAULT = 18;
const AGE_MAX_DEFAULT = 60;
const HEIGHT_CM_MIN = HEIGHT_OPTIONS[0].cm;
const HEIGHT_CM_MAX = HEIGHT_OPTIONS[HEIGHT_OPTIONS.length - 1].cm;

function cmToLabel(cm: number) {
  const found = HEIGHT_OPTIONS.find((h) => h.cm === cm);
  if (found) return found.label;
  // closest
  const closest = HEIGHT_OPTIONS.reduce((a, b) =>
    Math.abs(b.cm - cm) < Math.abs(a.cm - cm) ? b : a,
  );
  return closest.label;
}

function PreferencesPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();

  const prefsQ = useQuery({
    queryKey: ["my-preferences"],
    queryFn: getMyPreferences,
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
        .select("code, name, sort_order")
        .order("sort_order");
      if (error) throw error;
      return data ?? [];
    },
  });

  // Local form state
  const [ageRange, setAgeRange] = useState<[number, number]>([AGE_MIN_DEFAULT, AGE_MAX_DEFAULT]);
  const [heightRange, setHeightRange] = useState<[number, number]>([HEIGHT_CM_MIN, HEIGHT_CM_MAX]);
  const [marital, setMarital] = useState<MaritalStatus[]>([]);
  const [religions, setReligions] = useState<string[]>([]);
  const [casteIds, setCasteIds] = useState<string[]>([]);
  const [tongues, setTongues] = useState<string[]>([]);
  const [countries, setCountries] = useState<string[]>([]);
  const [educations, setEducations] = useState<string[]>([]);
  const [physical, setPhysical] = useState<PhysicalStatus[]>([]);
  const [diet, setDiet] = useState<DietType | "">("");
  const [hydrated, setHydrated] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  // Hydrate from server data once
  useEffect(() => {
    if (!prefsQ.data || hydrated || isDirty) return;
    const p = prefsQ.data.preferences;
    if (p) {
      setAgeRange([p.age_min ?? AGE_MIN_DEFAULT, p.age_max ?? AGE_MAX_DEFAULT]);
      setHeightRange([
        p.height_min_cm ?? HEIGHT_CM_MIN,
        p.height_max_cm ?? HEIGHT_CM_MAX,
      ]);
      setMarital((p.marital_statuses as MaritalStatus[]) ?? []);
      setReligions(p.religions ?? []);
      setCasteIds(p.caste_ids ?? []);
      setTongues(p.mother_tongues ?? []);
      setCountries(p.countries ?? []);
      setEducations(p.educations ?? []);
      setPhysical((p.physical_statuses as PhysicalStatus[]) ?? []);
      setDiet((p.diet_pref as DietType) ?? "");
      setHydrated(true);
    }
  }, [prefsQ.data, hydrated]);

  const saveM = useMutation({
    mutationFn: async () => {
      return updateMyPreferences({
        age_min: Math.max(18, ageRange[0]),
        age_max: ageRange[1],
        height_min_cm: heightRange[0],
        height_max_cm: heightRange[1],
        marital_statuses: marital.length ? marital : null,
        religions: religions.length ? religions : null,
        caste_ids: casteIds.length ? casteIds : null,
        mother_tongues: tongues.length ? tongues : null,
        countries: countries.length ? countries : null,
        educations: educations.length ? educations : null,
        physical_statuses: physical.length ? physical : null,
        diet_pref: diet || null,
      });
    },
    onSuccess: () => {
      toast.success("Preferences saved");
      setHydrated(false); // Allow re-hydration if data changes on server
      qc.invalidateQueries({ queryKey: ["my-preferences"] });
    },
    onError: (e: unknown) => {
      const msg = e instanceof Error ? e.message : "Could not save preferences";
      toast.error(msg);
    },
  });

  const religionOptions = useMemo(
    () => RELIGIONS.map((r) => ({ value: r, label: r })),
    [],
  );
  const tongueOptions = useMemo(
    () => LANGUAGES.map((l) => ({ value: l, label: l })),
    [],
  );
  const eduOptions = useMemo(
    () => EDUCATIONS.map((e) => ({ value: e, label: e })),
    [],
  );
  const countryOptions = useMemo(
    () => (countriesQ.data ?? []).map((c) => ({ value: c.code, label: c.name })),
    [countriesQ.data],
  );

  // Filter castes by selected religions if any
  const filteredCastes = useMemo(() => {
    const all = castesQ.data ?? [];
    if (!religions.length) return all;
    return all.filter((c) => religions.includes(c.religion));
  }, [castesQ.data, religions]);

  if (prefsQ.isLoading) {
    return (
      <SiteShell>
        <div className="container mx-auto px-4 py-20 text-center text-muted-foreground">
          Loading preferences…
        </div>
      </SiteShell>
    );
  }

  if (!prefsQ.data || !prefsQ.data.profile) {
    return (
      <SiteShell>
        <section className="container mx-auto max-w-xl px-4 py-16 text-center">
          <h1 className="font-serif text-3xl font-semibold">Finish your profile first</h1>
          <p className="mt-3 text-muted-foreground">
            We need a few basic details before you can set partner preferences.
          </p>
          <Button asChild className="mt-6 bg-gradient-brand text-primary-foreground">
            <Link to="/onboarding">Continue onboarding</Link>
          </Button>
        </section>
      </SiteShell>
    );
  }

  return (
    <SiteShell>
      <section className="container mx-auto max-w-3xl px-4 py-10">
        <Link
          to="/dashboard"
          className="inline-flex items-center text-sm text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="mr-1 h-4 w-4" /> Back to dashboard
        </Link>

        <div className="mt-4 flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-gold" />
          <p className="text-sm uppercase tracking-[0.2em] text-gold">Step 1 of matchmaking</p>
        </div>
        <h1 className="mt-2 font-serif text-3xl font-semibold md:text-4xl">
          What are you looking for?
        </h1>
        <p className="mt-2 text-muted-foreground">
          Set your partner preferences. Leave any field empty to keep it open.
          You can change these any time.
        </p>

        <Card className="mt-8 space-y-8 border-border/60 bg-card p-6 md:p-8">
          {/* Age */}
          <div>
            <div className="flex items-center justify-between">
              <Label>Age range</Label>
              <span className="text-sm text-muted-foreground">
                {ageRange[0]} – {ageRange[1]} yrs
              </span>
            </div>
            <Slider
              className="mt-4"
              min={18}
              max={75}
              step={1}
              value={ageRange}
              onValueChange={(v) => setAgeRange([v[0], v[1]] as [number, number])}
            />
          </div>

          {/* Height */}
          <div>
            <div className="flex items-center justify-between">
              <Label>Height range</Label>
              <span className="text-sm text-muted-foreground">
                {cmToLabel(heightRange[0])} – {cmToLabel(heightRange[1])}
              </span>
            </div>
            <Slider
              className="mt-4"
              min={HEIGHT_CM_MIN}
              max={HEIGHT_CM_MAX}
              step={1}
              value={heightRange}
              onValueChange={(v) => setHeightRange([v[0], v[1]] as [number, number])}
            />
          </div>

          {/* Marital status */}
          <div>
            <Label>Marital status</Label>
            <div className="mt-3">
              <ChipMultiSelect
                options={MARITAL_OPTIONS}
                value={marital}
                onChange={setMarital}
                helper="Empty = open to any marital status."
              />
            </div>
          </div>

          {/* Religion */}
          <div>
            <Label>Religion</Label>
            <div className="mt-3">
              <ChipMultiSelect
                options={religionOptions}
                value={religions}
                onChange={(v) => {
                  setReligions(v);
                  // If religions are selected, clear any castes that don't belong
                  if (v.length > 0 && castesQ.data) {
                    const validCasteIds = castesQ.data
                      .filter((c) => v.includes(c.religion))
                      .map((c) => c.id);
                    setCasteIds((prev) => prev.filter((id) => validCasteIds.includes(id)));
                  } else if (v.length === 0) {
                    // Optional: keep castes or clear them when no religion is selected
                  }
                }}
                helper="Empty = open to any religion."
              />
            </div>
          </div>

          {/* Caste */}
          <div>
            <Label>Community / Caste</Label>
            <div className="mt-3">
              <CasteMultiSelect
                options={filteredCastes}
                value={casteIds}
                onChange={setCasteIds}
                loading={castesQ.isLoading}
              />
              <p className="mt-2 text-xs text-muted-foreground">
                {religions.length
                  ? "Showing communities for the religions you selected above."
                  : "Showing all communities. Pick a religion to narrow down."}
              </p>
            </div>
          </div>

          {/* Mother tongue */}
          <div>
            <Label>Mother tongue</Label>
            <div className="mt-3">
              <ChipMultiSelect
                options={tongueOptions}
                value={tongues}
                onChange={setTongues}
                helper="Empty = open to any language."
              />
            </div>
          </div>

          {/* Country */}
          <div>
            <Label>Country</Label>
            <div className="mt-3">
              <ChipMultiSelect
                options={countryOptions}
                value={countries}
                onChange={setCountries}
                helper="Empty = open to any country."
              />
            </div>
          </div>

          {/* Education */}
          <div>
            <Label>Education</Label>
            <div className="mt-3">
              <ChipMultiSelect
                options={eduOptions}
                value={educations}
                onChange={setEducations}
                helper="Empty = open to any education."
              />
            </div>
          </div>

          {/* Physical status */}
          <div>
            <Label>Physical status</Label>
            <div className="mt-3">
              <ChipMultiSelect
                options={PHYSICAL_OPTIONS}
                value={physical}
                onChange={setPhysical}
                helper="Empty = open to both."
              />
            </div>
          </div>

          {/* Diet */}
          <div>
            <Label>Diet preference</Label>
            <div className="mt-3 max-w-xs">
              <Select
                value={diet || "any"}
                onValueChange={(v) => setDiet(v === "any" ? "" : (v as DietType))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Any" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any</SelectItem>
                  {DIETS.map((d) => (
                    <SelectItem key={d.value} value={d.value}>
                      {d.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </Card>

        <div className="sticky bottom-4 mt-6 flex justify-end md:static md:mt-8">
          <Button
            size="lg"
            className="w-full bg-gradient-brand text-primary-foreground shadow-gold md:w-auto"
            disabled={saveM.isPending}
            onClick={() => saveM.mutate()}
          >
            <Save className="mr-2 h-4 w-4" />
            {saveM.isPending ? "Saving…" : "Save preferences"}
          </Button>
        </div>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Saved preferences power your search filters and recommended matches.
        </p>
      </section>
    </SiteShell>
  );
}
