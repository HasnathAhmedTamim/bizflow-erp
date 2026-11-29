"use client";

import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import type { Product } from "@/features/products/api";
import { formatMoney } from "@/lib/money";

type Props = {
  /** undefined while loading */
  products: Product[] | undefined;
  onAdd: (productId: number, quantity: number) => void;
};

export function AddToCartForm({ products, onAdd }: Props) {
  const [selectedId, setSelectedId] = useState("");
  const [quantity, setQuantity] = useState(1);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const productId = Number(selectedId);
    if (!productId || quantity < 1) return;
    onAdd(productId, quantity);
    setSelectedId("");
    setQuantity(1);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-wrap items-end gap-3 rounded-lg border bg-white p-4"
    >
      <FormField label="Product" className="min-w-[16rem] flex-1">
        <select
          className="input"
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          disabled={!products}
          required
        >
          <option value="">{products ? "Select a product…" : "Loading…"}</option>
          {products?.map((p) => (
            <option key={p.id} value={p.id} disabled={p.stock_quantity === 0}>
              {p.name} ({p.sku}) — {formatMoney(p.price)} ·{" "}
              {p.stock_quantity === 0 ? "out of stock" : `${p.stock_quantity} in stock`}
            </option>
          ))}
        </select>
      </FormField>
      <FormField label="Qty" className="w-24">
        <input
          className="input"
          type="number"
          min={1}
          max={1000}
          value={quantity}
          onChange={(e) => setQuantity(Number(e.target.value))}
          required
        />
      </FormField>
      <Button type="submit" variant="secondary">
        Add
      </Button>
    </form>
  );
}
