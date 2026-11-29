"use client";

import Link from "next/link";
import { Fragment, useEffect, useState } from "react";

import { ApiError, type Paginated } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { listOrders, type Order, type OrderStatus } from "@/lib/orders";

type Result = { key: string; data?: Paginated<Order>; error?: string };

const STATUS_STYLE: Record<OrderStatus, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  CONFIRMED: "bg-green-100 text-green-800",
  CANCELLED: "bg-gray-100 text-gray-500",
};

export default function OrdersPage() {
  const { user } = useAuth();
  const isStaff = Boolean(user?.is_staff);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<Result | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);

  const key = String(page);
  useEffect(() => {
    let cancelled = false;
    listOrders(page)
      .then((data) => {
        if (!cancelled) setResult({ key, data });
      })
      .catch((err) => {
        if (!cancelled) {
          setResult({
            key,
            error: err instanceof ApiError ? err.message : "Could not load orders.",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [key, page]);

  const loading = result?.key !== key;
  const data = result?.data;
  const columns = isStaff ? 6 : 5;

  return (
    <div className="space-y-5">
      <div className="flex items-center">
        <h1 className="mr-auto text-2xl font-semibold">{isStaff ? "All orders" : "My orders"}</h1>
        <Link
          href="/orders/new"
          className="rounded bg-indigo-600 px-4 py-2 text-sm text-white hover:bg-indigo-700"
        >
          New order
        </Link>
      </div>

      {result?.error && (
        <p className="rounded bg-red-50 p-3 text-sm text-red-700">{result.error}</p>
      )}

      <div className={`overflow-x-auto rounded-lg border bg-white ${loading ? "opacity-60" : ""}`}>
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-3">Order</th>
              {isStaff && <th className="px-4 py-3">Customer</th>}
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3 text-right">Items</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {data?.results.map((order) => (
              <Fragment key={order.id}>
                <tr
                  className="cursor-pointer border-b hover:bg-gray-50"
                  onClick={() => setOpenId(openId === order.id ? null : order.id)}
                >
                  <td className="px-4 py-3 font-medium">
                    {openId === order.id ? "▾" : "▸"} #{order.id}
                  </td>
                  {isStaff && <td className="px-4 py-3">{order.user}</td>}
                  <td className="px-4 py-3 text-gray-600">
                    {new Date(order.created_at).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {order.items.reduce((sum, item) => sum + item.quantity, 0)}
                  </td>
                  <td className="px-4 py-3 text-right font-medium">${order.total}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded px-2 py-0.5 text-xs ${STATUS_STYLE[order.status]}`}>
                      {order.status}
                    </span>
                  </td>
                </tr>
                {openId === order.id && (
                  <tr className="border-b bg-gray-50">
                    <td colSpan={columns} className="px-8 py-3">
                      <table className="w-full text-xs">
                        <thead className="text-gray-500">
                          <tr>
                            <th className="py-1 text-left">Product</th>
                            <th className="py-1 text-right">Qty</th>
                            <th className="py-1 text-right">Unit price</th>
                            <th className="py-1 text-right">Line total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {order.items.map((item) => (
                            <tr key={item.id}>
                              <td className="py-1">
                                {item.product_name}{" "}
                                <span className="font-mono text-gray-400">{item.product_sku}</span>
                              </td>
                              <td className="py-1 text-right">{item.quantity}</td>
                              <td className="py-1 text-right">${item.unit_price}</td>
                              <td className="py-1 text-right">${item.line_total}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
            {data && data.results.length === 0 && (
              <tr>
                <td colSpan={columns} className="px-4 py-8 text-center text-gray-500">
                  No orders yet.{" "}
                  <Link href="/orders/new" className="text-indigo-600 underline">
                    Place your first order
                  </Link>
                </td>
              </tr>
            )}
            {!data && !result?.error && (
              <tr>
                <td colSpan={columns} className="px-4 py-8 text-center text-gray-400">
                  Loading…
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {data && (
        <div className="flex items-center justify-between text-sm text-gray-600">
          <span>
            {data.count} order{data.count === 1 ? "" : "s"} · page {page}
          </span>
          <div className="space-x-2">
            <button
              className="rounded border px-3 py-1 disabled:opacity-40"
              disabled={!data.previous || loading}
              onClick={() => setPage((p) => p - 1)}
            >
              ← Prev
            </button>
            <button
              className="rounded border px-3 py-1 disabled:opacity-40"
              disabled={!data.next || loading}
              onClick={() => setPage((p) => p + 1)}
            >
              Next →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
