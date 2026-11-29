"use client";

import Link from "next/link";

import { Alert } from "@/components/ui/Alert";
import { PageHeader } from "@/components/ui/PageHeader";
import { useAuth } from "@/features/auth/AuthProvider";
import { listOrders } from "@/features/orders/api";
import { listProducts } from "@/features/products/api";
import { useApiQuery } from "@/hooks/useApiQuery";

async function loadStats() {
  const [products, orders] = await Promise.all([listProducts(), listOrders()]);
  return { products: products.count, orders: orders.count };
}

export function DashboardOverview() {
  const { user } = useAuth();
  const isStaff = Boolean(user?.is_staff);
  const { data: stats, error } = useApiQuery("dashboard-stats", loadStats);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${user?.username ?? ""}`}
        subtitle={
          isStaff
            ? "Signed in as staff (can manage products, sees all orders)"
            : "Signed in as customer"
        }
      />

      {error && <Alert>{error}</Alert>}

      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard href="/products" label="Products" value={stats?.products} />
        <StatCard href="/orders" label={isStaff ? "All orders" : "My orders"} value={stats?.orders} />
      </div>
    </div>
  );
}

function StatCard({ href, label, value }: { href: string; label: string; value?: number }) {
  return (
    <Link href={href} className="rounded-lg border bg-white p-5 shadow-sm hover:border-indigo-300">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="mt-1 text-3xl font-semibold">{value ?? "…"}</p>
    </Link>
  );
}
