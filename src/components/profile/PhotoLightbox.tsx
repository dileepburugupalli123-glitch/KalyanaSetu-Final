import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X, Heart, BadgeCheck, Crown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { ProfilePhotoSigned } from "@/lib/profile-detail-helpers";

type Props = {
  open: boolean;
  onClose: () => void;
  photos: ProfilePhotoSigned[];
  startIndex?: number;
  profileCode?: string | null;
  fullName?: string | null;
  age?: number | null;
  verified?: boolean;
  paid?: boolean;
  onLike?: () => void;
  likeLoading?: boolean;
};

export function PhotoLightbox({
  open,
  onClose,
  photos,
  startIndex = 0,
  profileCode,
  fullName,
  age,
  verified,
  paid,
  onLike,
  likeLoading,
}: Props) {
  const [idx, setIdx] = useState(startIndex);
  const usable = photos.filter((p) => p.signedUrl);

  useEffect(() => {
    if (open) setIdx(Math.min(startIndex, Math.max(0, usable.length - 1)));
  }, [open, startIndex, usable.length]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setIdx((i) => (i + 1) % usable.length);
      if (e.key === "ArrowLeft")
        setIdx((i) => (i - 1 + usable.length) % usable.length);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, usable.length, onClose]);

  if (!open) return null;
  if (usable.length === 0) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background/95 p-6">
        <p className="text-muted-foreground">No photos available.</p>
        <Button onClick={onClose} variant="ghost" className="absolute right-4 top-4">
          <X className="h-5 w-5" />
        </Button>
      </div>
    );
  }

  const current = usable[idx];

  return (
    <div
      className="fixed inset-0 z-[100] flex animate-in fade-in bg-black/95 backdrop-blur-md duration-200"
      onClick={onClose}
    >
      {/* Photo area */}
      <div
        className="relative flex flex-1 items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-10 rounded-full bg-white/10 p-2 text-white transition-colors hover:bg-white/20"
          aria-label="Close"
        >
          <X className="h-6 w-6" />
        </button>

        <div className="absolute left-1/2 top-4 z-10 -translate-x-1/2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white backdrop-blur">
          {idx + 1} / {usable.length}
        </div>

        {usable.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => setIdx((i) => (i - 1 + usable.length) % usable.length)}
              className="absolute left-4 z-10 rounded-full bg-white/10 p-3 text-white transition-colors hover:bg-white/20"
              aria-label="Previous"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={() => setIdx((i) => (i + 1) % usable.length)}
              className="absolute right-4 z-10 rounded-full bg-white/10 p-3 text-white transition-colors hover:bg-white/20"
              aria-label="Next"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </>
        )}

        <img
          src={current.signedUrl ?? ""}
          alt={`Photo ${idx + 1}`}
          className="max-h-[90vh] max-w-full object-contain animate-in zoom-in-95 duration-200"
        />
      </div>

      {/* Sidebar */}
      <aside
        className="hidden w-80 shrink-0 flex-col border-l border-white/10 bg-card/95 p-6 backdrop-blur md:flex"
        onClick={(e) => e.stopPropagation()}
      >
        {profileCode && (
          <p className="text-xs uppercase tracking-[0.2em] text-gold">{profileCode}</p>
        )}
        <h2 className="mt-1 font-serif text-2xl font-semibold text-foreground">
          {fullName ?? "Member"}
        </h2>
        {age != null && (
          <p className="mt-1 text-sm text-muted-foreground">{age} years</p>
        )}

        <div className="mt-3 flex flex-wrap gap-1.5">
          {verified && (
            <Badge className="gap-1 bg-emerald-600/15 text-emerald-700 hover:bg-emerald-600/20">
              <BadgeCheck className="h-3 w-3" /> Verified
            </Badge>
          )}
          {paid && (
            <Badge className="gap-1 bg-purple-600/15 text-purple-700 hover:bg-purple-600/20">
              <Crown className="h-3 w-3" /> Paid Member
            </Badge>
          )}
        </div>

        <div className="mt-auto pt-6">
          {onLike && (
            <Button
              onClick={onLike}
              disabled={likeLoading}
              className="w-full bg-gradient-brand text-primary-foreground"
              size="lg"
            >
              <Heart className="mr-2 h-4 w-4" /> Like this member
            </Button>
          )}
        </div>
      </aside>
    </div>
  );
}
