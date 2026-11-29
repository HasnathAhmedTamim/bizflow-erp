"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { apiFetch, ApiError, type Paginated } from "@/lib/api";
import { useAuth } from "@/lib/auth";

type Stats = { products: number; orders: number };

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadStats() {
      try {
        const [products, orders] = await Promise.all([
          apiFetch<Paginated<unknown>>("/products/"),
          apiFetch<Paginated<unknown>>("/orders/"),
        ]);
        setStats({ products: products.count, orders: orders.count });
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Could not load dashboard.");
      }
    }
    loadStats();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Welcome, {user?.username}</h1>
        <p className="text-sm text-gray-500">
          Signed in as{" "}
          {user?.is_staff ? "staff (can manage products, sees all orders)" : "customer"}
        </p>
      </div>

      {error && <p className="rounded bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard href="/products" label="Products" value={stats?.products} />
        <StatCard
          href="/orders"
          label={user?.is_staff ? "All orders" : "My orders"}
          value={stats?.orders}
        />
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
