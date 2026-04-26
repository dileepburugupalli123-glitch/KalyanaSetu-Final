import { Link } from "@tanstack/react-router";
import { Crown, Sparkles } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  feature?: string;
};

export function PremiumFeatureModal({ open, onOpenChange, feature = "this feature" }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gradient-brand text-primary-foreground shadow-elegant">
            <Crown className="h-7 w-7" />
          </div>
          <DialogTitle className="text-center font-serif text-2xl">Premium feature</DialogTitle>
          <DialogDescription className="text-center">
            {feature.charAt(0).toUpperCase() + feature.slice(1)} is available to KalyanaSetu Premium
            members. Upgrade to connect directly and unlock the full experience.
          </DialogDescription>
        </DialogHeader>

        <ul className="space-y-2 rounded-xl bg-muted/40 p-4 text-sm">
          <li className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-gold" /> Direct messaging & calls
          </li>
          <li className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-gold" /> Full contact & horoscope details
          </li>
          <li className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-gold" /> Priority in daily recommendations
          </li>
        </ul>

        <DialogFooter className="sm:flex-col sm:gap-2 sm:space-x-0">
          <Button asChild className="w-full bg-gradient-brand text-primary-foreground" size="lg">
            <Link to="/upgrade">Upgrade to Premium</Link>
          </Button>
          <Button variant="ghost" onClick={() => onOpenChange(false)} className="w-full">
            Maybe later
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
