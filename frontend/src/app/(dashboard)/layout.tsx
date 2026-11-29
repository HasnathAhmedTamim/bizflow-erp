import { AppHeader } from "@/components/layout/AppHeader";
import { RequireAuth } from "@/features/auth/RequireAuth";

// (dashboard) is a route group: shared guard + header, no effect on the URL.
export default function DashboardLayout({ children }: LayoutProps<"/">) {
  return (
    <RequireAuth>
      <AppHeader />
      <main className="mx-auto max-w-5xl px-6 py-8">{children}</main>
    </RequireAuth>
  );
}
