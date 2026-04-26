import { createFileRoute, Outlet } from "@tanstack/react-router";
import { requireAuth } from "@/lib/route-guards";

export const Route = createFileRoute("/me")({
  beforeLoad: () => requireAuth("/me"),
  component: () => (
    <>
      <Outlet />
    </>
  ),
});
