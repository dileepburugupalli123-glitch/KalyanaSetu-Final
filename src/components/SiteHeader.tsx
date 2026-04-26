import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Menu,
  X,
  Home as HomeIcon,
  Heart,
  Users as UsersIcon,
  MessageSquare,
  Sparkles,
  Crown,
  User as UserIcon,
  ShieldCheck,
  LogOut,
  SlidersHorizontal,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { isCurrentUserAdmin } from "@/lib/admin-helpers";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { NotificationDot } from "@/components/NotificationDot";
import { getGlobalUnreadCount } from "@/lib/chat-helpers";
import { getMyProfile } from "@/lib/profile-helpers";

const publicLinks = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About" },
  { to: "/how-it-works", label: "How it works" },
  { to: "/success-stories", label: "Success Stories" },
  { to: "/contact", label: "Contact" },
] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();

  const adminQ = useQuery({
    queryKey: ["is-admin"],
    queryFn: isCurrentUserAdmin,
    enabled: !!user,
    staleTime: 60_000,
  });

  const meQ = useQuery({ queryKey: ["my-profile"], queryFn: getMyProfile, enabled: !!user });
  const unreadQ = useQuery({
    queryKey: ["unread-messages-count"],
    queryFn: () => getGlobalUnreadCount(meQ.data!.id),
    enabled: !!meQ.data?.id,
    refetchInterval: 30000,
  });

  const isAuthed = !!user;
  const initials = (user?.user_metadata?.full_name || user?.email || "?")
    .split(/\s+|@/)[0]
    .slice(0, 2)
    .toUpperCase();

  async function handleSignOut() {
    await signOut();
    setOpen(false);
    navigate({ to: "/" });
  }

  const authedLinkClass =
    "inline-flex items-center gap-1.5 text-sm font-medium text-foreground/75 transition-colors hover:text-primary data-[status=active]:text-primary data-[status=active]:font-semibold";

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/60 bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="container mx-auto flex h-16 items-center justify-between gap-4 px-4">
        <Logo size="md" />

        {/* Public nav (logged out) */}
        {!isAuthed && (
          <nav className="hidden items-center gap-7 md:flex">
            {publicLinks.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                activeOptions={{ exact: l.to === "/" }}
                className="text-sm font-medium text-foreground/75 transition-colors hover:text-primary data-[status=active]:text-primary data-[status=active]:font-semibold"
              >
                {l.label}
              </Link>
            ))}
          </nav>
        )}

        {/* Authed nav */}
        {isAuthed && (
          <nav className="hidden items-center gap-6 md:flex">
            <Link to="/dashboard" className={authedLinkClass}>
              <HomeIcon className="h-4 w-4" /> Home
            </Link>
            <Link
              to="/search"
              search={{ page: 1 }}
              className={authedLinkClass}
            >
              <Heart className="h-4 w-4" /> Matches
            </Link>
            <Link to="/me/interests" className={authedLinkClass}>
              <UsersIcon className="h-4 w-4" /> Interests
            </Link>
            <Link to="/me/inbox" className={`relative ${authedLinkClass}`}>
              <MessageSquare className="h-4 w-4" />
              <span>Messages</span>
              {!!unreadQ.data && unreadQ.data > 0 && (
                <NotificationDot className="top-0 -right-2" />
              )}
            </Link>
            <Link to="/success-stories" className={authedLinkClass}>
              <Sparkles className="h-4 w-4" /> Success Stories
            </Link>
            <Link to="/upgrade" className={authedLinkClass}>
              <Crown className="h-4 w-4 text-gold" /> Subscription
            </Link>
          </nav>
        )}

        <div className="hidden items-center gap-1 md:flex">
          {loading ? null : isAuthed ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="ml-1 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <Avatar className="h-9 w-9">
                    <AvatarFallback className="bg-primary/15 text-primary text-sm">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuItem asChild>
                  <Link to="/me">
                    <UserIcon className="mr-2 h-4 w-4" /> My profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/search" search={{ page: 1 }}>
                    <SlidersHorizontal className="mr-2 h-4 w-4" /> Preferences
                  </Link>
                </DropdownMenuItem>
                {adminQ.data && (
                  <DropdownMenuItem asChild>
                    <Link to="/admin">
                      <ShieldCheck className="mr-2 h-4 w-4" /> Admin
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut}>
                  <LogOut className="mr-2 h-4 w-4" /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link to="/auth">Login</Link>
              </Button>
              <Button
                asChild
                size="sm"
                className="bg-gradient-brand text-primary-foreground hover:opacity-95"
              >
                <Link to="/auth" search={{ mode: "signup" }}>
                  Register Free
                </Link>
              </Button>
            </>
          )}
        </div>

        <button
          type="button"
          className="rounded-md p-2 text-foreground md:hidden"
          aria-label="Toggle menu"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-border/60 bg-background md:hidden">
          <div className="container mx-auto flex flex-col gap-1 px-4 py-3">
            {!isAuthed &&
              publicLinks.map((l) => (
                <Link
                  key={l.to}
                  to={l.to}
                  onClick={() => setOpen(false)}
                  activeOptions={{ exact: l.to === "/" }}
                  className="rounded-md px-3 py-2 text-sm font-medium text-foreground/80 hover:bg-accent hover:text-accent-foreground data-[status=active]:bg-accent data-[status=active]:text-primary"
                >
                  {l.label}
                </Link>
              ))}
            {isAuthed && (
              <div className="flex flex-col gap-1">
                <Link to="/dashboard" onClick={() => setOpen(false)} className="rounded-md px-3 py-2 text-sm font-medium hover:bg-accent">
                  <HomeIcon className="mr-2 inline h-4 w-4" /> Home
                </Link>
                <Link to="/search" search={{ page: 1 }} onClick={() => setOpen(false)} className="rounded-md px-3 py-2 text-sm font-medium hover:bg-accent">
                  <Heart className="mr-2 inline h-4 w-4" /> Matches
                </Link>
                <Link to="/me/interests" onClick={() => setOpen(false)} className="rounded-md px-3 py-2 text-sm font-medium hover:bg-accent">
                  <UsersIcon className="mr-2 inline h-4 w-4" /> Interests
                </Link>
                <Link to="/me/inbox" onClick={() => setOpen(false)} className="rounded-md px-3 py-2 text-sm font-medium hover:bg-accent">
                  <MessageSquare className="mr-2 inline h-4 w-4" /> Messages
                </Link>
                <Link to="/success-stories" onClick={() => setOpen(false)} className="rounded-md px-3 py-2 text-sm font-medium hover:bg-accent">
                  <Sparkles className="mr-2 inline h-4 w-4" /> Success Stories
                </Link>
                <Link to="/upgrade" onClick={() => setOpen(false)} className="rounded-md px-3 py-2 text-sm font-medium hover:bg-accent">
                  <Crown className="mr-2 inline h-4 w-4 text-gold" /> Subscription
                </Link>
                <div className="my-1 border-t border-border/60" />
                <Link to="/me" onClick={() => setOpen(false)} className="rounded-md px-3 py-2 text-sm font-medium hover:bg-accent">
                  <UserIcon className="mr-2 inline h-4 w-4" /> My profile
                </Link>
                <Link to="/search" search={{ page: 1 }} onClick={() => setOpen(false)} className="rounded-md px-3 py-2 text-sm font-medium hover:bg-accent">
                  <SlidersHorizontal className="mr-2 inline h-4 w-4" /> Preferences
                </Link>
                {adminQ.data && (
                  <Link to="/admin" onClick={() => setOpen(false)} className="rounded-md px-3 py-2 text-sm font-medium hover:bg-accent">
                    <ShieldCheck className="mr-2 inline h-4 w-4" /> Admin
                  </Link>
                )}
                <button onClick={handleSignOut} className="mt-1 rounded-md px-3 py-2 text-left text-sm font-medium text-destructive hover:bg-accent">
                  <LogOut className="mr-2 inline h-4 w-4" /> Sign out
                </button>
              </div>
            )}
            {!isAuthed && (
              <div className="mt-2 flex gap-2 border-t border-border/60 pt-3">
                <Button asChild variant="outline" className="flex-1">
                  <Link to="/auth" onClick={() => setOpen(false)}>Login</Link>
                </Button>
                <Button asChild className="flex-1 bg-gradient-brand text-primary-foreground">
                  <Link to="/auth" search={{ mode: "signup" }} onClick={() => setOpen(false)}>
                    Register
                  </Link>
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
