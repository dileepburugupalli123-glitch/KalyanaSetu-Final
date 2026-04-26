import { useEffect, useMemo, useState } from "react";
import {
  createFileRoute,
  Link,
  useNavigate,
} from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import {
  Search as SearchIcon,
  SlidersHorizontal,
  ArrowLeft,
  ArrowRight,
  X,
  Hash,
  Filter as FilterIcon,
} from "lucide-react";

import { SiteShell } from "@/components/SiteShell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { ProfileResultCard } from "@/components/profile/ProfileResultCard";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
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
import { getMyPreferences } from "@/lib/preferences-helpers";
import { HEIGHT_OPTIONS } from "@/lib/height-utils";
import {
  searchProfiles,
  findByProfileCode,
  cmToFtIn,
  SEARCH_PAGE_SIZE,
} from "@/lib/search-helpers";
import { getFallbackProfiles } from "@/lib/discovery-helpers";
import { EmptyMatchesState } from "@/components/profile/EmptyMatchesState";
import type { Database } from "@/integrations/supabase/types";

type MaritalStatus = Database["public"]["Enums"]["marital_status_type"];
type DietType = Database["public"]["Enums"]["diet_type"];
type PhysicalStatus = Database["public"]["Enums"]["physical_status_type"];
type Gender = Database["public"]["Enums"]["gender_type"];

const RELIGIONS = ["Hindu", "Muslim", "Christian", "Sikh", "Jain", "Buddhist", "Parsi", "Other"];
const LANGUAGES = [
  "Telugu", "Tamil", "Kannada", "Malayalam", "Hindi", "Marathi", "Gujarati",
  "Bengali", "Punjabi", "Odia", "Urdu", "English", "Other",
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

const HEIGHT_CM_MIN = HEIGHT_OPTIONS[0].cm;
const HEIGHT_CM_MAX = HEIGHT_OPTIONS[HEIGHT_OPTIONS.length - 1].cm;

const csv = (s: string) =>
  s.split(",").map((x) => x.trim()).filter(Boolean);

const searchSchema = z.object({
  page: fallback(z.number().int().min(1), 1).default(1),
  gender: fallback(z.enum(["male", "female", "other"]).optional(), undefined),
  ageMin: fallback(z.number().int().min(18).max(80).optional(), undefined),
  ageMax: fallback(z.number().int().min(18).max(80).optional(), undefined),
  heightMinCm: fallback(z.number().int().optional(), undefined),
  heightMaxCm: fallback(z.number().int().optional(), undefined),
  religion: fallback(z.string().optional(), undefined),
  caste: fallback(z.string().optional(), undefined), // csv ids
  tongue: fallback(z.string().optional(), undefined),
  country: fallback(z.string().optional(), undefined),
  marital: fallback(z.string().optional(), undefined),
  diet: fallback(
    z.enum(["vegetarian", "non_vegetarian", "eggetarian", "vegan", "jain"]).optional(),
    undefined,
  ),
  physical: fallback(z.string().optional(), undefined),
  star: fallback(z.string().optional(), undefined),
  raasi: fallback(z.string().optional(), undefined),
});

export const Route = createFileRoute("/search")({
  beforeLoad: () => requireAuth("/search"),
  validateSearch: zodValidator(searchSchema),
  head: () => ({
    meta: [
      { title: "Browse profiles — KalyanaSetu" },
      { name: "description", content: "Search verified KalyanaSetu profiles by community, language, location, and astro." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SearchPage,
});

function SearchPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"criteria" | "id">("criteria");
  const [idQuery, setIdQuery] = useState("");
  const [idTrigger, setIdTrigger] = useState("");

  // ===== Decode URL → arrays =====
  const religions = search.religion ? csv(search.religion) : [];
  const casteIds = search.caste ? csv(search.caste) : [];
  const tongues = search.tongue ? csv(search.tongue) : [];
  const countries = search.country ? csv(search.country) : [];
  const marital = (search.marital ? csv(search.marital) : []) as MaritalStatus[];
  const physical = (search.physical ? csv(search.physical) : []) as PhysicalStatus[];

  function setSearch(next: Record<string, unknown>) {
    navigate({
      to: "/search",
      search: (prev) => ({ ...prev, ...next, page: 1 }),
    });
  }

  // ===== Lookup data =====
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

  const nakshatrasQ = useQuery({
    queryKey: ["nakshatras"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("nakshatras")
        .select("id, name, sort_order")
        .order("sort_order");
      if (error) throw error;
      return data ?? [];
    },
  });

  const raasisQ = useQuery({
    queryKey: ["raasis"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("raasis")
        .select("id, name, sort_order")
        .order("sort_order");
      if (error) throw error;
      return data ?? [];
    },
  });

  // ===== Seed defaults from preferences if URL is empty =====
  const prefsQ = useQuery({
    queryKey: ["my-preferences"],
    queryFn: getMyPreferences,
  });

  const [seeded, setSeeded] = useState(false);
  useEffect(() => {
    if (seeded || !prefsQ.data) return;
    setSeeded(true);

    // Only seed if URL has no filter params at all
    const hasAny =
      search.gender || search.religion || search.caste || search.tongue ||
      search.country || search.marital || search.physical || search.diet ||
      search.ageMin || search.ageMax || search.heightMinCm || search.heightMaxCm;
    if (hasAny) return;

    const myProfile = prefsQ.data.profile;
    const p = prefsQ.data.preferences;
    const next: Record<string, unknown> = {};

    // Default to opposite gender
    if (myProfile?.gender === "male") next.gender = "female";
    else if (myProfile?.gender === "female") next.gender = "male";

    if (p) {
      if (p.age_min) next.ageMin = p.age_min;
      if (p.age_max) next.ageMax = p.age_max;
      if (p.height_min_cm) next.heightMinCm = p.height_min_cm;
      if (p.height_max_cm) next.heightMaxCm = p.height_max_cm;
      if (p.religions?.length) next.religion = p.religions.join(",");
      if (p.caste_ids?.length) next.caste = p.caste_ids.join(",");
      if (p.mother_tongues?.length) next.tongue = p.mother_tongues.join(",");
      if (p.countries?.length) next.country = p.countries.join(",");
      if (p.marital_statuses?.length) next.marital = p.marital_statuses.join(",");
      if (p.physical_statuses?.length) next.physical = p.physical_statuses.join(",");
      if (p.diet_pref) next.diet = p.diet_pref;
    }

    if (Object.keys(next).length) {
      navigate({ to: "/search", search: { ...search, ...next, page: 1 } });
    }
  }, [prefsQ.data, seeded, search, navigate]);

  // ===== Run search =====
  const filters = {
    gender: search.gender,
    ageMin: search.ageMin,
    ageMax: search.ageMax,
    heightMinCm: search.heightMinCm,
    heightMaxCm: search.heightMaxCm,
    religions: religions.length ? religions : undefined,
    casteIds: casteIds.length ? casteIds : undefined,
    motherTongues: tongues.length ? tongues : undefined,
    countries: countries.length ? countries : undefined,
    maritalStatuses: marital.length ? marital : undefined,
    diet: search.diet,
    physicalStatuses: physical.length ? physical : undefined,
    star: search.star,
    raasi: search.raasi,
  };

  const resultsQ = useQuery({
    queryKey: ["search-profiles", filters, search.page],
    queryFn: () => searchProfiles(filters, search.page),
    enabled: mode === "criteria",
  });

  const fallbackQ = useQuery({
    queryKey: ["search-fallback"],
    queryFn: () => getFallbackProfiles(5),
    enabled: mode === "criteria" && !resultsQ.isLoading && (resultsQ.data?.rows.length ?? 0) === 0,
    staleTime: 1000 * 60 * 5,
  });

  const idLookupQ = useQuery({
    queryKey: ["search-id-lookup", idTrigger],
    queryFn: () => findByProfileCode(idTrigger),
    enabled: mode === "id" && idTrigger.length > 0,
  });

  const totalPages = resultsQ.data
    ? Math.max(1, Math.ceil(resultsQ.data.total / SEARCH_PAGE_SIZE))
    : 1;

  // Active filter chips for top of page
  const activeChips: { key: string; label: string; clear: () => void }[] = [];
  if (search.gender) activeChips.push({
    key: "gender",
    label: search.gender === "male" ? "Men" : search.gender === "female" ? "Women" : "Other",
    clear: () => setSearch({ gender: undefined }),
  });
  if (search.ageMin || search.ageMax) activeChips.push({
    key: "age",
    label: `${search.ageMin ?? 18}–${search.ageMax ?? 75} yrs`,
    clear: () => setSearch({ ageMin: undefined, ageMax: undefined }),
  });
  religions.forEach((r) => activeChips.push({
    key: `r-${r}`, label: r,
    clear: () => setSearch({ religion: religions.filter((x) => x !== r).join(",") || undefined }),
  }));
  tongues.forEach((t) => activeChips.push({
    key: `t-${t}`, label: t,
    clear: () => setSearch({ tongue: tongues.filter((x) => x !== t).join(",") || undefined }),
  }));

  const filteredCastesForFilter = useMemo(() => {
    const all = castesQ.data ?? [];
    if (!religions.length) return all;
    return all.filter((c) => religions.includes(c.religion));
  }, [castesQ.data, religions]);

  // ====== Filters Panel (used on desktop sidebar + mobile sheet) ======
  function FiltersPanel() {
    return (
      <div className="space-y-6">
        <div>
          <Label>Looking for</Label>
          <Select
            value={search.gender ?? "any"}
            onValueChange={(v) => setSearch({ gender: v === "any" ? undefined : (v as Gender) })}
          >
            <SelectTrigger className="mt-2"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="any">Anyone</SelectItem>
              <SelectItem value="female">Women</SelectItem>
              <SelectItem value="male">Men</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <Label>Age</Label>
            <span className="text-xs text-muted-foreground">
              {search.ageMin ?? 18} – {search.ageMax ?? 75}
            </span>
          </div>
          <Slider
            className="mt-3"
            min={18} max={75} step={1}
            value={[search.ageMin ?? 18, search.ageMax ?? 75]}
            onValueChange={(v) => setSearch({ ageMin: v[0], ageMax: v[1] })}
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <Label>Height</Label>
            <span className="text-xs text-muted-foreground">
              {cmToFtIn(search.heightMinCm ?? HEIGHT_CM_MIN)} – {cmToFtIn(search.heightMaxCm ?? HEIGHT_CM_MAX)}
            </span>
          </div>
          <Slider
            className="mt-3"
            min={HEIGHT_CM_MIN} max={HEIGHT_CM_MAX} step={1}
            value={[search.heightMinCm ?? HEIGHT_CM_MIN, search.heightMaxCm ?? HEIGHT_CM_MAX]}
            onValueChange={(v) => setSearch({ heightMinCm: v[0], heightMaxCm: v[1] })}
          />
        </div>

        <div>
          <Label>Marital status</Label>
          <div className="mt-3">
            <ChipMultiSelect
              options={MARITAL_OPTIONS}
              value={marital}
              onChange={(v) => setSearch({ marital: v.join(",") || undefined })}
            />
          </div>
        </div>

        <div>
          <Label>Religion</Label>
          <div className="mt-3">
            <ChipMultiSelect
              options={RELIGIONS.map((r) => ({ value: r, label: r }))}
              value={religions}
              onChange={(v) => setSearch({ religion: v.join(",") || undefined, caste: undefined })}
            />
          </div>
        </div>

        <div>
          <Label>Community</Label>
          <div className="mt-3">
            <CasteMultiSelect
              options={filteredCastesForFilter}
              value={casteIds}
              onChange={(v) => setSearch({ caste: v.join(",") || undefined })}
              loading={castesQ.isLoading}
            />
          </div>
        </div>

        <div>
          <Label>Mother tongue</Label>
          <div className="mt-3">
            <ChipMultiSelect
              options={LANGUAGES.map((l) => ({ value: l, label: l }))}
              value={tongues}
              onChange={(v) => setSearch({ tongue: v.join(",") || undefined })}
            />
          </div>
        </div>

        <div>
          <Label>Country</Label>
          <div className="mt-3">
            <ChipMultiSelect
              options={(countriesQ.data ?? []).map((c) => ({ value: c.code, label: c.name }))}
              value={countries}
              onChange={(v) => setSearch({ country: v.join(",") || undefined })}
            />
          </div>
        </div>

        <div>
          <Label>Physical status</Label>
          <div className="mt-3">
            <ChipMultiSelect
              options={PHYSICAL_OPTIONS}
              value={physical}
              onChange={(v) => setSearch({ physical: v.join(",") || undefined })}
            />
          </div>
        </div>

        <div>
          <Label>Diet</Label>
          <Select
            value={search.diet ?? "any"}
            onValueChange={(v) => setSearch({ diet: v === "any" ? undefined : (v as DietType) })}
          >
            <SelectTrigger className="mt-2"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="any">Any</SelectItem>
              {DIETS.map((d) => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Star (Nakshatra)</Label>
            <Select
              value={search.star ?? "any"}
              onValueChange={(v) => setSearch({ star: v === "any" ? undefined : v })}
            >
              <SelectTrigger className="mt-2"><SelectValue placeholder="Any" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="any">Any</SelectItem>
                {(nakshatrasQ.data ?? []).map((n) => (
                  <SelectItem key={n.id} value={n.name}>{n.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Raasi</Label>
            <Select
              value={search.raasi ?? "any"}
              onValueChange={(v) => setSearch({ raasi: v === "any" ? undefined : v })}
            >
              <SelectTrigger className="mt-2"><SelectValue placeholder="Any" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="any">Any</SelectItem>
                {(raasisQ.data ?? []).map((n) => (
                  <SelectItem key={n.id} value={n.name}>{n.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Button
          variant="outline"
          className="w-full"
          onClick={() =>
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            navigate({ to: "/search", search: { page: 1 } })
          }
        >
          Clear all filters
        </Button>
      </div>
    );
  }

  return (
    <SiteShell>
      <section className="container mx-auto px-4 py-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <Link to="/dashboard" className="inline-flex items-center text-sm text-muted-foreground hover:text-primary">
              <ArrowLeft className="mr-1 h-4 w-4" /> Back
            </Link>
            <div className="mt-2 flex items-center gap-2">
              <SearchIcon className="h-5 w-5 text-gold" />
              <h1 className="font-serif text-3xl font-semibold md:text-4xl">Browse profiles</h1>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Verified KalyanaSetu members. {resultsQ.data ? `${resultsQ.data.total} matching` : "Searching…"}
            </p>
          </div>

          {/* Mobile filters toggle */}
          <div className="lg:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline">
                  <SlidersHorizontal className="mr-2 h-4 w-4" /> Filters
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[88vw] overflow-y-auto sm:w-[420px]">
                <SheetHeader>
                  <SheetTitle>Filters</SheetTitle>
                </SheetHeader>
                <div className="mt-6"><FiltersPanel /></div>
              </SheetContent>
            </Sheet>
          </div>
        </div>

        {/* Mode toggle: Criteria vs Profile ID */}
        <div className="mt-5 flex flex-col gap-3 rounded-xl border border-border/60 bg-card/60 p-3 sm:flex-row sm:items-center">
          <div className="inline-flex rounded-lg border border-border/60 bg-background p-1">
            <button
              type="button"
              onClick={() => setMode("criteria")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                mode === "criteria"
                  ? "bg-gradient-brand text-primary-foreground shadow"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <FilterIcon className="h-4 w-4" /> Search by criteria
            </button>
            <button
              type="button"
              onClick={() => setMode("id")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                mode === "id"
                  ? "bg-gradient-brand text-primary-foreground shadow"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Hash className="h-4 w-4" /> Profile ID
            </button>
          </div>

          {mode === "id" && (
            <form
              className="flex flex-1 items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                setIdTrigger(idQuery.trim().toUpperCase());
              }}
            >
              <Input
                value={idQuery}
                onChange={(e) => setIdQuery(e.target.value)}
                placeholder="e.g. KS-001023"
                className="font-mono uppercase"
                autoFocus
              />
              <Button type="submit" className="bg-gradient-brand text-primary-foreground">
                <SearchIcon className="mr-1 h-4 w-4" /> Find
              </Button>
            </form>
          )}
        </div>

        {mode === "criteria" && activeChips.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {activeChips.map((c) => (
              <Badge key={c.key} variant="secondary" className="gap-1 pr-1">
                {c.label}
                <button
                  type="button"
                  onClick={c.clear}
                  className="ml-1 rounded-full hover:bg-muted-foreground/20"
                  aria-label={`Clear ${c.label}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        )}

        {mode === "id" ? (
          <div className="mt-6">
            {!idTrigger ? (
              <Card className="p-10 text-center text-muted-foreground">
                Enter a KalyanaSetu profile ID above (e.g. <span className="font-mono">KS-001023</span>) and press <strong>Find</strong>.
              </Card>
            ) : idLookupQ.isLoading ? (
              <Card className="h-64 animate-pulse border-border/60 bg-muted/30" />
            ) : idLookupQ.data ? (
              <div className="mx-auto max-w-md">
                <ProfileResultCard profile={idLookupQ.data} />
              </div>
            ) : (
              <Card className="p-10 text-center">
                <p className="font-serif text-xl">No profile found</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  We couldn't find a verified profile with ID <span className="font-mono">{idTrigger}</span>.
                </p>
              </Card>
            )}
          </div>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-[280px_1fr]">
            {/* Sidebar (desktop) */}
            <aside className="hidden lg:block">
              <Card className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto border-border/60 p-5">
                <FiltersPanel />
              </Card>
            </aside>

            {/* Results */}
            <div>
              {resultsQ.isLoading ? (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <Card key={i} className="h-64 animate-pulse border-border/60 bg-muted/30" />
                  ))}
                </div>
              ) : resultsQ.error ? (
                <Card className="p-8 text-center text-sm text-destructive">
                  Could not load profiles. Please try again.
                </Card>
              ) : !resultsQ.data?.rows.length ? (
                <EmptyMatchesState fallback={fallbackQ.data ?? []} loading={fallbackQ.isLoading} />
              ) : (
                <>
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {resultsQ.data.rows.map((p) => (
                      <ProfileResultCard key={p.id ?? p.profile_code ?? Math.random()} profile={p} />
                    ))}
                  </div>

                  {totalPages > 1 && (
                    <div className="mt-8 flex items-center justify-center gap-3">
                      <Button
                        variant="outline" size="sm"
                        disabled={search.page <= 1}
                        onClick={() =>
                          navigate({
                            to: "/search",
                            search: (prev) => ({ ...prev, page: Math.max(1, (prev.page ?? 1) - 1) }),
                          })
                        }
                      >
                        <ArrowLeft className="mr-1 h-4 w-4" /> Prev
                      </Button>
                      <span className="text-sm text-muted-foreground">
                        Page {search.page} of {totalPages}
                      </span>
                      <Button
                        variant="outline" size="sm"
                        disabled={search.page >= totalPages}
                        onClick={() =>
                          navigate({
                            to: "/search",
                            search: (prev) => ({ ...prev, page: Math.min(totalPages, (prev.page ?? 1) + 1) }),
                          })
                        }
                      >
                        Next <ArrowRight className="ml-1 h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </section>
    </SiteShell>
  );
}
