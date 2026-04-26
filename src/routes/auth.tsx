import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, Eye, EyeOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { trackEvent } from "@/lib/analytics";
import { recordReferralOnSignup } from "@/lib/referral-helpers";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

const authSearchSchema = z.object({
  mode: fallback(z.enum(["signin", "signup"]), "signin").default("signin"),
  redirect: fallback(z.string(), "/onboarding").default("/onboarding"),
});

export const Route = createFileRoute("/auth")({
  validateSearch: zodValidator(authSearchSchema),
  head: () => ({
    meta: [
      { title: "Login or Register — KalyanaSetu" },
      {
        name: "description",
        content:
          "Sign in to KalyanaSetu or register a free account to start finding your life partner.",
      },
    ],
  }),
  component: AuthPage,
});

const PROFILE_FOR = [
  { value: "self", label: "Myself" },
  { value: "son", label: "Son" },
  { value: "daughter", label: "Daughter" },
  { value: "sister", label: "Sister" },
  { value: "brother", label: "Brother" },
  { value: "relative", label: "Relative" },
  { value: "friend", label: "Friend" },
];

const COUNTRY_CODES = [
  { code: "+91", label: "🇮🇳 +91" },
  { code: "+1", label: "🇺🇸 +1" },
  { code: "+44", label: "🇬🇧 +44" },
  { code: "+61", label: "🇦🇺 +61" },
  { code: "+971", label: "🇦🇪 +971" },
  { code: "+65", label: "🇸🇬 +65" },
];

function mobileToEmail(dial: string, mobile: string) {
  const cleanDial = dial.replace("+", "");
  const cleanMobile = mobile.replace(/\D/g, "");
  return `m${cleanDial}${cleanMobile}@mobile.kalyanasetu.app`;
}

function AuthPage() {
  const { mode, redirect } = Route.useSearch();
  const navigate = useNavigate();
  const [authMethod, setAuthMethod] = useState<"mobile" | "email">("mobile");
  const [email, setEmail] = useState("");
  const [dial, setDial] = useState("+91");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [profileFor, setProfileFor] = useState("self");
  const [loading, setLoading] = useState(false);

  const isSignup = mode === "signup";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const credEmail = authMethod === "mobile"
        ? mobileToEmail(dial, mobile)
        : email.trim().toLowerCase();

      if (authMethod === "mobile" && !/^\d{6,15}$/.test(mobile.replace(/\D/g, ""))) {
        throw new Error("Please enter a valid mobile number.");
      }

      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email: credEmail,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}${redirect}`,
            data: {
              full_name: fullName,
              profile_for: profileFor,
              ...(authMethod === "mobile"
                ? { mobile_country_code: dial, mobile_number: mobile.replace(/\D/g, "") }
                : {}),
            },
          },
        });
        if (error) throw error;

        // Save mobile + profile_for on the auto-created profile row
        if (data.user) {
          await supabase
            .from("profiles")
            .update({
              profile_for: profileFor as "self" | "son" | "daughter" | "sister" | "brother" | "relative" | "friend",
              ...(authMethod === "mobile"
                ? { mobile_country_code: dial, mobile_number: mobile.replace(/\D/g, "") }
                : {}),
            })
            .eq("user_id", data.user.id);
        }

        // Attribute referral if a ?ref=... was captured earlier
        if (data.user) {
          await recordReferralOnSignup(data.user.id, credEmail);
        }
        trackEvent("user_signup", {
          method: authMethod,
          profile_for: profileFor,
        });

        toast.success("Account created! Let's set up your profile.");
        navigate({ to: redirect });
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: credEmail,
          password,
        });
        if (error) throw error;
        trackEvent("user_login", { method: authMethod });
        toast.success("Welcome back!");
        navigate({ to: redirect });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}${redirect}` },
      });
      if (error) throw error;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Google sign-in failed";
      toast.error(message);
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-gradient-hero">
      <header className="container mx-auto px-4 py-6">
        <Logo size="md" />
      </header>

      <main className="container mx-auto flex flex-1 items-center justify-center px-4 py-10">
        <Card className="w-full max-w-md border-border/60 bg-card p-8 shadow-elegant">
          <h1 className="font-serif text-3xl font-semibold text-foreground">
            {isSignup ? "Create your account" : "Welcome back"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {isSignup
              ? "Begin your journey to finding the right partner."
              : "Sign in to continue your search."}
          </p>

          <Button
            type="button"
            variant="outline"
            className="mt-6 w-full"
            onClick={handleGoogle}
            disabled={loading}
          >
            <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
              <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A10.99 10.99 0 0 0 12 23z" />
              <path fill="currentColor" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.07H2.18A10.99 10.99 0 0 0 1 12c0 1.77.42 3.45 1.18 4.93l3.66-2.83z" />
              <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.83C6.71 7.31 9.14 5.38 12 5.38z" />
            </svg>
            Continue with Google
          </Button>

          <div className="my-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-border" />
            <span className="text-xs uppercase tracking-wider text-muted-foreground">or</span>
            <span className="h-px flex-1 bg-border" />
          </div>

          <Tabs value={authMethod} onValueChange={(v) => setAuthMethod(v as "mobile" | "email")}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="mobile">Mobile</TabsTrigger>
              <TabsTrigger value="email">Email</TabsTrigger>
            </TabsList>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {isSignup && (
                <>
                  <div className="space-y-2">
                    <Label>Profile created for</Label>
                    <Select value={profileFor} onValueChange={setProfileFor}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {PROFILE_FOR.map((p) => (
                          <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="fullName">
                      {profileFor === "self" ? "Your full name" : "Their full name"}
                    </Label>
                    <Input
                      id="fullName"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      maxLength={120}
                      placeholder="As per official ID"
                    />
                  </div>
                </>
              )}

              <TabsContent value="mobile" className="m-0 space-y-2">
                <Label htmlFor="mobile">Mobile number</Label>
                <div className="flex gap-2">
                  <Select value={dial} onValueChange={setDial}>
                    <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {COUNTRY_CODES.map((c) => (
                        <SelectItem key={c.code} value={c.code}>{c.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    id="mobile"
                    type="tel"
                    inputMode="numeric"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    required={authMethod === "mobile"}
                    maxLength={15}
                    placeholder="Enter mobile number"
                  />
                </div>
              </TabsContent>

              <TabsContent value="email" className="m-0 space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required={authMethod === "email"}
                  maxLength={255}
                  placeholder="you@example.com"
                />
              </TabsContent>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  {!isSignup && (
                    <Link
                      to="/reset-password"
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      Forgot Password?
                    </Link>
                  )}
                </div>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                    maxLength={72}
                    placeholder={isSignup ? "At least 6 characters" : "Enter your password"}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground hover:text-foreground"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full bg-gradient-brand text-primary-foreground shadow-elegant"
                disabled={loading}
              >
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isSignup ? "Register Free" : "Login"}
              </Button>
            </form>
          </Tabs>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {isSignup ? "Already have an account? " : "New to KalyanaSetu? "}
            <Link
              to="/auth"
              search={{ mode: isSignup ? "signin" : "signup", redirect }}
              className="font-medium text-primary hover:underline"
            >
              {isSignup ? "Login" : "Register free"}
            </Link>
          </p>

          {isSignup && (
            <p className="mt-3 text-center text-xs text-muted-foreground">
              By clicking Register Free, you agree to our{" "}
              <Link to="/about" className="text-primary hover:underline">Terms</Link> and{" "}
              <Link to="/about" className="text-primary hover:underline">Privacy Policy</Link>.
            </p>
          )}

          <p className="mt-6 text-center text-xs text-muted-foreground">
            <Link to="/" className="hover:text-primary">← Back to home</Link>
          </p>
        </Card>
      </main>
    </div>
  );
}
