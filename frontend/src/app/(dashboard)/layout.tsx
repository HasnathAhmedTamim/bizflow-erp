import { NavBar } from "@/components/NavBar";
import { RequireAuth } from "@/components/RequireAuth";

// (dashboard) is a route group: it groups pages under one layout without adding to the URL.
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth>
      <NavBar />
      <main className="mx-auto max-w-5xl px-6 py-8">{children}</main>
    </RequireAuth>
  );
}
