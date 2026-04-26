import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { ShieldCheck, Users2, Tag, Flag, ArrowLeft } from "lucide-react";
import { SiteShell } from "@/components/SiteShell";
import { requireAdmin } from "@/lib/route-guards";

export const Route = createFileRoute("/admin")({
  beforeLoad: () => requireAdmin("/admin"),
  head: () => ({
    meta: [
      { title: "Admin — KalyanaSetu" },
      { name: "description", content: "KalyanaSetu admin tools." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminLayout,
});

function AdminLayout() {
  return (
    <SiteShell>
      <section className="container mx-auto max-w-6xl px-4 py-8">
        <Link to="/dashboard" className="inline-flex items-center text-sm text-muted-foreground hover:text-primary">
          <ArrowLeft className="mr-1 h-4 w-4" /> Back to dashboard
        </Link>
        <div className="mt-3 flex items-center gap-2">
          <ShieldCheck className="h-6 w-6 text-gold" />
          <h1 className="font-serif text-3xl font-semibold">Admin tools</h1>
        </div>

        <nav className="mt-6 flex flex-wrap gap-2 border-b border-border/60 pb-3">
          <AdminTab to="/admin" label="Overview" icon={ShieldCheck} exact />
          <AdminTab to="/admin/verifications" label="Verifications" icon={Users2} />
          <AdminTab to="/admin/castes" label="Caste requests" icon={Tag} />
          <AdminTab to="/admin/reports" label="Reports" icon={Flag} />
        </nav>

        <div className="mt-6">
          <Outlet />
        </div>
      </section>
    </SiteShell>
  );
}

function AdminTab({
  to,
  label,
  icon: Icon,
  exact,
}: {
  to: "/admin" | "/admin/verifications" | "/admin/castes" | "/admin/reports";
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
}) {
  return (
    <Link
      to={to}
      activeOptions={{ exact: !!exact }}
      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground data-[status=active]:bg-primary data-[status=active]:text-primary-foreground"
    >
      <Icon className="h-4 w-4" /> {label}
    </Link>
  );
}
