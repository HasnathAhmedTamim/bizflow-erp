"use client";

import { useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { useAuth } from "@/features/auth/AuthProvider";
import { listProducts, updateProduct, type Product } from "@/features/products/api";
import { ProductForm } from "@/features/products/ProductForm";
import { ProductTable } from "@/features/products/ProductTable";
import { useApiQuery } from "@/hooks/useApiQuery";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { errorMessage } from "@/lib/api-errors";

const ORDERINGS = [
  { value: "name", label: "Name A–Z" },
  { value: "price", label: "Price: low → high" },
  { value: "-price", label: "Price: high → low" },
  { value: "stock_quantity", label: "Stock: low → high" },
];

type Notice = { tone: "success" | "error"; text: string };

export function ProductsView() {
  const { user } = useAuth();
  const canManage = Boolean(user?.is_staff);

  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput.trim(), 300);
  const [ordering, setOrdering] = useState("name");

  // The page resets to 1 whenever the filters change (derived, no extra effect)
  const filterKey = `${search}|${ordering}`;
  const [paging, setPaging] = useState({ filterKey, page: 1 });
  const page = paging.filterKey === filterKey ? paging.page : 1;

  const { data, error, loading, reload } = useApiQuery(`products|${filterKey}|${page}`, () =>
    listProducts({ search, ordering, page }),
  );

  const [editing, setEditing] = useState<Product | "new" | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  function handleSaved(product: Product) {
    setEditing(null);
    setNotice({ tone: "success", text: `Saved ${product.sku}.` });
    reload();
  }

  async function toggleActive(product: Product) {
    try {
      await updateProduct(product.id, { is_active: !product.is_active });
      setNotice({
        tone: "success",
        text: `${product.sku} ${product.is_active ? "deactivated" : "activated"}.`,
      });
      reload();
    } catch (err) {
      setNotice({ tone: "error", text: errorMessage(err) });
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Products"
        actions={
          <>
            <input
              type="search"
              className="input max-w-xs"
              placeholder="Search SKU, name, description…"
              aria-label="Search products"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <select
              className="input max-w-[12rem]"
              aria-label="Sort products"
              value={ordering}
              onChange={(e) => setOrdering(e.target.value)}
            >
              {ORDERINGS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            {canManage && <Button onClick={() => setEditing("new")}>New product</Button>}
          </>
        }
      />

      {notice && (
        <Alert tone={notice.tone} onDismiss={() => setNotice(null)}>
          {notice.text}
        </Alert>
      )}

      {editing && (
        <ProductForm
          key={editing === "new" ? "new" : editing.id}
          product={editing === "new" ? undefined : editing}
          onSaved={handleSaved}
          onCancel={() => setEditing(null)}
        />
      )}

      {error && <Alert>{error}</Alert>}

      <ProductTable
        products={data?.results ?? (error ? [] : undefined)}
        loading={loading}
        canManage={canManage}
        onEdit={setEditing}
        onToggleActive={toggleActive}
      />

      {data && (
        <Pagination
          noun="product"
          page={page}
          count={data.count}
          hasPrevious={Boolean(data.previous)}
          hasNext={Boolean(data.next)}
          disabled={loading}
          onPageChange={(next) => setPaging({ filterKey, page: next })}
        />
      )}
    </div>
  );
}
