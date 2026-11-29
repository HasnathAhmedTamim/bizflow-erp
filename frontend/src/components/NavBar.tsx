"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { useAuth } from "@/lib/auth";

const LINKS = [
  { href: "/", label: "Dashboard" },
  { href: "/products", label: "Products" },
  { href: "/orders", label: "Orders" },
] as const;

export function NavBar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  function handleLogout() {
    logout();
    router.replace("/login");
  }

  return (
    <header className="border-b bg-white">
      <nav className="mx-auto flex max-w-5xl items-center gap-6 px-6 py-3">
        <span className="font-semibold text-indigo-600">BizFlow ERP</span>
        {LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={
              (link.href === "/" ? pathname === "/" : pathname.startsWith(link.href))
                ?"text-sm font-medium text-gray-900"
                : "text-sm text-gray-500 hover:text-gray-900"
            }
          >
            {link.label}
          </Link>
        ))}
        <div className="ml-auto flex items-center gap-3 text-sm">
          <span>{user?.username}</span>
          {user?.is_staff && (
            <span className="rounded bg-indigo-100 px-2 py-0.5 text-xs text-indigo-700">
              staff
            </span>
          )}
          <button onClick={handleLogout} className="rounded border px-3 py-1 hover:bg-gray-100">
            Logout
          </button>
        </div>
      </nav>
    </header>
  );
}
