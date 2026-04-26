import { Link } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border/60 bg-card">
      <div className="container mx-auto px-4 py-12">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Logo size="md" />
            <p className="mt-4 max-w-md text-sm text-muted-foreground">
              KalyanaSetu is a premium matrimony platform connecting hearts and
              families across communities, with verified profiles and complete
              privacy controls.
            </p>
          </div>

          <div>
            <h4 className="font-serif text-base font-semibold text-foreground">Explore</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link to="/about" className="text-muted-foreground hover:text-primary">About us</Link></li>
              <li><Link to="/how-it-works" className="text-muted-foreground hover:text-primary">How it works</Link></li>
              <li><Link to="/success-stories" className="text-muted-foreground hover:text-primary">Success stories</Link></li>
              <li><Link to="/contact" className="text-muted-foreground hover:text-primary">Contact</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-serif text-base font-semibold text-foreground">Get started</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link to="/auth" className="text-muted-foreground hover:text-primary">Sign in</Link></li>
              <li><Link to="/auth" search={{ mode: "signup" }} className="text-muted-foreground hover:text-primary">Register free</Link></li>
            </ul>
          </div>
        </div>

        <div className="gold-divider my-8" />

        <p className="text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} KalyanaSetu. Connecting Hearts &amp; Families.
        </p>
      </div>
    </footer>
  );
}
