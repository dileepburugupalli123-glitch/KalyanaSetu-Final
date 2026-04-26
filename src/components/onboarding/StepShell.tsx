import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Check } from "lucide-react";
import { ONBOARDING_TOTAL_STEPS, STEP_TITLES, type OnboardingStep } from "@/lib/profile-helpers";

interface Props {
  step: OnboardingStep;
  title?: string;
  subtitle?: string;
  children: ReactNode;
  onBack?: () => void;
  onNext: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
  saving?: boolean;
  isLast?: boolean;
}

export function StepShell({
  step,
  title,
  subtitle,
  children,
  onBack,
  onNext,
  nextLabel,
  nextDisabled,
  saving,
  isLast,
}: Props) {
  const pct = (step / ONBOARDING_TOTAL_STEPS) * 100;
  return (
    <div className="mx-auto w-full max-w-3xl">
      <div className="mb-6 flex items-center justify-between text-sm">
        <p className="uppercase tracking-[0.2em] text-gold">
          Step {step} of {ONBOARDING_TOTAL_STEPS}
        </p>
        <p className="text-muted-foreground">{Math.round(pct)}% complete</p>
      </div>
      <Progress value={pct} className="mb-8 h-1.5" />
      <Card className="border-border/60 bg-card p-6 shadow-soft md:p-10">
        <h2 className="font-serif text-3xl font-semibold text-foreground md:text-4xl">
          {title ?? STEP_TITLES[step]}
        </h2>
        {subtitle && (
          <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>
        )}
        <div className="mt-8 space-y-5">{children}</div>
        <div className="mt-10 flex items-center justify-between gap-3">
          <Button
            variant="ghost"
            onClick={onBack}
            disabled={!onBack || saving}
            className="text-muted-foreground"
          >
            <ChevronLeft className="mr-1 h-4 w-4" /> Back
          </Button>
          <Button
            onClick={onNext}
            disabled={nextDisabled || saving}
            className="bg-gradient-brand text-primary-foreground"
          >
            {saving ? "Saving…" : nextLabel ?? (isLast ? "Finish" : "Next")}
            {isLast ? <Check className="ml-1 h-4 w-4" /> : <ChevronRight className="ml-1 h-4 w-4" />}
          </Button>
        </div>
      </Card>
    </div>
  );
}
