"use client";

import { useEffect, useState } from "react";

import { ProductForm } from "@/components/ProductForm";
import { ApiError, type Paginated } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { listProducts, updateProduct, type Product } from "@/lib/products";

const ORDERINGS = [
  { value: "name", label: "Name A–Z" },
  { value: "price", label: "Price: low → high" },
  { value: "-price", label: "Price: high → low" },
  { value: "stock_quantity", label: "Stock: low → high" },
];

type Result = { key: string; data?: Paginated<Product>; error?: string };

export default function ProductsPage() {
  const { user } = useAuth();
  const isStaff = Boolean(user?.is_staff);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [ordering, setOrdering] = useState("name");
  const [version, setVersion] = useState(0); // bump to refetch
  const [result, setResult] = useState<Result | null>(null);
  const [editing, setEditing] = useState<Product | "new" | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Debounce: apply the search 300 ms after the user stops typing
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Fetch whenever the query changes. The result remembers which query it belongs to.
  const key = `${search}|${page}|${ordering}|${version}|${isStaff}`;
  useEffect(() => {
    let cancelled = false;
    listProducts({ search, page, ordering, activeOnly: !isStaff })
      .then((data) => {
        if (!cancelled) setResult({ key, data });
      })
      .catch((err) => {
        if (!cancelled) {
          setResult({
            key,
            error: err instanceof ApiError ? err.message : "Could not load products.",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [key, search, page, ordering, isStaff]);

  const loading = result?.key !== key;
  const data = result?.data;

  function handleSaved(product: Product) {
    setEditing(null);
    setNotice(`Saved ${product.sku}.`);
    setVersion((v) => v + 1);
  }

  async function toggleActive(product: Product) {
    try {
      await updateProduct(product.id, { is_active: !product.is_active });
      setNotice(`${product.sku} ${product.is_active ? "deactivated" : "activated"}.`);
      setVersion((v) => v + 1);
    } catch (err) {
      setNotice(err instanceof ApiError ? err.message : "Update failed.");
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-2xl font-semibold">Products</h1>
        <input
          className="input max-w-xs"
          placeholder="Search SKU, name, description…"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <select
          className="input max-w-[12rem]"
          value={ordering}
          onChange={(e) => {
            setOrdering(e.target.value);
            setPage(1);
          }}
        >
          {ORDERINGS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        {isStaff && (
          <button
            onClick={() => setEditing("new")}
            className="rounded bg-indigo-600 px-4 py-2 text-sm text-white hover:bg-indigo-700"
          >
            New product
          </button>
        )}
      </div>

      {notice && (
        <p className="rounded bg-green-50 p-2 text-sm text-green-800">
          {notice}{" "}
          <button className="ml-2 underline" onClick={() => setNotice(null)}>
            dismiss
          </button>
        </p>
      )}

      {editing && (
        <ProductForm
          key={editing === "new" ? "new" : editing.id}
          product={editing === "new" ? undefined : editing}
          onSaved={handleSaved}
          onCancel={() => setEditing(null)}
        />
      )}

      {result?.error && (
        <p className="rounded bg-red-50 p-3 text-sm text-red-700">{result.error}</p>
      )}

      <div className={`overflow-x-auto rounded-lg border bg-white ${loading ? "opacity-60" : ""}`}>
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3 text-right">Price</th>
              <th className="px-4 py-3 text-right">Stock</th>
              <th className="px-4 py-3">Status</th>
              {isStaff && <th className="px-4 py-3" />}
            </tr>
          </thead>
          <tbody>
            {data?.results.map((p) => (
              <tr key={p.id} className="border-b last:border-0">
                <td className="px-4 py-3 font-mono text-xs">{p.sku}</td>
                <td className="px-4 py-3">{p.name}</td>
                <td className="px-4 py-3 text-right">${p.price}</td>
                <td className="px-4 py-3 text-right">
                  <StockBadge qty={p.stock_quantity} />
                </td>
                <td className="px-4 py-3">
                  {p.is_active ? (
                    <span className="text-green-700">Active</span>
                  ) : (
                    <span className="text-gray-400">Inactive</span>
                  )}
                </td>
                {isStaff && (
                  <td className="space-x-3 px-4 py-3 text-right whitespace-nowrap">
                    <button
                      className="text-indigo-600 hover:underline"
                      onClick={() => setEditing(p)}
                    >
                      Edit
                    </button>
                    <button
                      className="text-gray-500 hover:underline"
                      onClick={() => toggleActive(p)}
                    >
                      {p.is_active ? "Deactivate" : "Activate"}
                    </button>
                  </td>
                )}
              </tr>
            ))}
            {data && data.results.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                  No products found.
                </td>
              </tr>
            )}
            {!data && !result?.error && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-400">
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
            {data.count} product{data.count === 1 ? "" : "s"} · page {page}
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

function StockBadge({ qty }: { qty: number }) {
  if (qty === 0) {
    return <span className="rounded bg-red-100 px-2 py-0.5 text-xs text-red-700">Out of stock</span>;
  }
  if (qty < 10) {
    return <span className="rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-800">{qty} low</span>;
  }
  return <span>{qty}</span>;
}
