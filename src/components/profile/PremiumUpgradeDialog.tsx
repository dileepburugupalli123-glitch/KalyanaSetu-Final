import { useNavigate } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface PremiumUpgradeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  memberName?: string;
}

export function PremiumUpgradeDialog({ open, onOpenChange, memberName }: PremiumUpgradeDialogProps) {
  const navigate = useNavigate();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="flex flex-col items-center justify-center text-center">
          <div className="mb-4 rounded-full bg-gold/15 p-3 text-gold">
            <Sparkles className="h-6 w-6" />
          </div>
          <DialogTitle className="font-serif text-2xl text-foreground">Premium Feature</DialogTitle>
        </DialogHeader>
        <div className="py-4 text-center">
          <p className="text-muted-foreground leading-relaxed">
            Upgrade to <span className="font-semibold text-foreground">'Premium Gold'</span> to view <span className="font-semibold text-foreground">{memberName || "this member"}</span>'s verified mobile number and full horoscope details.
          </p>
        </div>
        <DialogFooter className="flex-col gap-2 sm:flex-col">
          <Button 
            className="w-full bg-gradient-brand text-primary-foreground shadow-elegant"
            onClick={() => {
              onOpenChange(false);
              navigate({ to: "/upgrade" });
            }}
          >
            Upgrade Now
          </Button>
          <Button 
            variant="ghost" 
            className="w-full"
            onClick={() => onOpenChange(false)}
          >
            Maybe later
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}