import logoSrc from "@/assets/logo.jpeg";
import { Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";

interface LogoProps {
  size?: "sm" | "md" | "lg";
  showText?: boolean;
  asLink?: boolean;
}

export function Logo({ size = "md", showText = true, asLink = true }: LogoProps) {
  const dim = size === "sm" ? 32 : size === "lg" ? 56 : 40;
  const { user } = useAuth();

  const inner = (
    <span className="flex items-center gap-3">
      <img
        src={logoSrc}
        alt="KalyanaSetu logo"
        width={dim}
        height={dim}
        className="rounded-md object-contain"
        style={{ width: dim, height: dim }}
      />
      {showText && (
        <span className="flex flex-col leading-none">
          <span className="font-serif text-xl font-semibold text-primary">
            KalyanaSetu
          </span>
          <span className="text-[10px] uppercase tracking-[0.2em] text-gold">
            Connecting Hearts &amp; Families
          </span>
        </span>
      )}
    </span>
  );

  if (!asLink) return inner;
  return (
    <Link to={user ? "/dashboard" : "/"} className="inline-flex items-center">
      {inner}
    </Link>
  );
}
