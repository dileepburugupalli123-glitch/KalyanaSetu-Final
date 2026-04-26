import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Loader2, Eye, EyeOff, CheckCircle2, Mail, KeyRound, Lock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import {
  InputOTP, InputOTPGroup, InputOTPSlot,
} from "@/components/ui/input-otp";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Reset Password — KalyanaSetu" },
      {
        name: "description",
        content: "Reset your KalyanaSetu account password using a verification code sent to your email.",
      },
    ],
  }),
  component: ResetPasswordPage,
});

type Step = "identifier" | "otp" | "new-password" | "success";

const STEPS: { key: Step; label: string; icon: typeof Mail }[] = [
  { key: "identifier", label: "Email", icon: Mail },
  { key: "otp", label: "Verify", icon: KeyRound },
  { key: "new-password", label: "New Password", icon: Lock },
];

function StepIndicator({ current }: { current: Step }) {
  const currentIdx = STEPS.findIndex((s) => s.key === current);
  const effectiveIdx = current === "success" ? STEPS.length - 1 : currentIdx;

  return (
    <div className="mb-8 flex items-center justify-center gap-2">
      {STEPS.map((s, i) => {
        const Icon = s.icon;
        const isActive = i === effectiveIdx;
        const isComplete = i < effectiveIdx || current === "success";
        return (
          <div key={s.key} className="flex items-center gap-2">
            <div
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-full border-2 transition-all",
                isComplete && "border-primary bg-primary text-primary-foreground",
                isActive && !isComplete && "border-primary bg-primary/10 text-primary",
                !isActive && !isComplete && "border-muted bg-background text-muted-foreground",
              )}
            >
              {isComplete ? <CheckCircle2 className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
            </div>
            {i < STEPS.length - 1 && (
              <div
                className={cn(
                  "h-0.5 w-8 transition-all sm:w-12",
                  isComplete ? "bg-primary" : "bg-muted",
                )}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>("identifier");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) {
        throw new Error("Please enter a valid email address.");
      }
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      toast.success("Verification code sent! Check your email.");
      setStep("otp");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send verification code");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) {
      toast.error("Please enter the 6-digit code.");
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: otp,
        type: "recovery",
      });
      if (error) throw error;
      toast.success("Code verified!");
      setStep("new-password");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Invalid or expired code");
    } finally {
      setLoading(false);
    }
  };

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      // Sign out so user re-authenticates with new password
      await supabase.auth.signOut();
      setStep("success");
      setTimeout(() => {
        navigate({ to: "/auth", search: { mode: "signin", redirect: "/dashboard" } });
      }, 2500);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update password");
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      toast.success("New code sent!");
      setOtp("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to resend");
    } finally {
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
          <h1 className="text-center font-serif text-3xl font-semibold text-foreground">
            Reset Password
          </h1>
          <p className="mt-2 text-center text-sm text-muted-foreground">
            {step === "identifier" && "Enter your email to receive a verification code."}
            {step === "otp" && `Enter the 6-digit code sent to ${email}.`}
            {step === "new-password" && "Choose a new password for your account."}
            {step === "success" && "Your password has been updated."}
          </p>

          <div className="mt-8">
            <StepIndicator current={step} />
          </div>

          {step === "identifier" && (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Registered Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="you@example.com"
                  autoFocus
                />
                <p className="text-xs text-muted-foreground">
                  Mobile-only accounts: please contact support to reset.
                </p>
              </div>
              <Button
                type="submit"
                className="w-full bg-gradient-brand text-primary-foreground shadow-elegant"
                disabled={loading}
              >
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Send Verification Code
              </Button>
            </form>
          )}

          {step === "otp" && (
            <form onSubmit={handleVerifyOtp} className="space-y-5">
              <div className="flex flex-col items-center space-y-3">
                <Label>Verification Code</Label>
                <InputOTP maxLength={6} value={otp} onChange={setOtp} autoFocus>
                  <InputOTPGroup>
                    <InputOTPSlot index={0} />
                    <InputOTPSlot index={1} />
                    <InputOTPSlot index={2} />
                    <InputOTPSlot index={3} />
                    <InputOTPSlot index={4} />
                    <InputOTPSlot index={5} />
                  </InputOTPGroup>
                </InputOTP>
              </div>
              <Button
                type="submit"
                className="w-full bg-gradient-brand text-primary-foreground shadow-elegant"
                disabled={loading || otp.length !== 6}
              >
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Verify Code
              </Button>
              <div className="flex items-center justify-between text-sm">
                <button
                  type="button"
                  onClick={() => setStep("identifier")}
                  className="text-muted-foreground hover:text-foreground"
                  disabled={loading}
                >
                  ← Change email
                </button>
                <button
                  type="button"
                  onClick={handleResendOtp}
                  className="font-medium text-primary hover:underline disabled:opacity-50"
                  disabled={loading}
                >
                  Resend code
                </button>
              </div>
            </form>
          )}

          {step === "new-password" && (
            <form onSubmit={handleSetPassword} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="new-password">New Password</Label>
                <div className="relative">
                  <Input
                    id="new-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                    maxLength={72}
                    placeholder="At least 6 characters"
                    className="pr-10"
                    autoFocus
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
                <p className="text-xs text-muted-foreground">Minimum 6 characters.</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-password">Confirm Password</Label>
                <Input
                  id="confirm-password"
                  type={showPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={6}
                  maxLength={72}
                  placeholder="Re-enter password"
                />
              </div>
              <Button
                type="submit"
                className="w-full bg-gradient-brand text-primary-foreground shadow-elegant"
                disabled={loading}
              >
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Update Password
              </Button>
            </form>
          )}

          {step === "success" && (
            <div className="flex flex-col items-center space-y-4 py-6 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                <CheckCircle2 className="h-10 w-10 text-primary" />
              </div>
              <div>
                <h2 className="font-serif text-xl font-semibold text-foreground">
                  Password Changed Successfully
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Redirecting you to login…
                </p>
              </div>
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
            </div>
          )}

          <p className="mt-6 text-center text-xs text-muted-foreground">
            <Link to="/auth" search={{ mode: "signin", redirect: "/dashboard" }} className="hover:text-primary">
              ← Back to Login
            </Link>
          </p>
        </Card>
      </main>
    </div>
  );
}
