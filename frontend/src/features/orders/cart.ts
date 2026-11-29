"use client";

import { useState } from "react";

import type { OrderLineInput } from "@/features/orders/api";
import type { Product } from "@/features/products/api";
import { toCents } from "@/lib/money";

/** The cart stores IDs only; product data (price, stock) is always looked up fresh. */
export type CartLine = { productId: number; quantity: number };

export type CartRow = CartLine & { product: Product; lineCents: number; overStock: boolean };

export function useCart() {
  const [lines, setLines] = useState<CartLine[]>([]);

  /** Adding a product already in the cart increases its quantity (one line per product). */
  function add(productId: number, quantity: number) {
    setLines((prev) =>
      prev.some((l) => l.productId === productId)
        ? prev.map((l) => (l.productId === productId ? { ...l, quantity: l.quantity + quantity } : l))
        : [...prev, { productId, quantity }],
    );
  }

  function setQuantity(productId: number, quantity: number) {
    setLines((prev) =>
      prev.map((l) => (l.productId === productId ? { ...l, quantity: Math.max(1, quantity) } : l)),
    );
  }

  function remove(productId: number) {
    setLines((prev) => prev.filter((l) => l.productId !== productId));
  }

  function clear() {
    setLines([]);
  }

  return { lines, add, setQuantity, remove, clear };
}

/** Join cart lines with current product data. Totals are integer cents (an estimate; the server decides). */
export function priceCart(lines: CartLine[], products: Product[]) {
  const byId = new Map(products.map((p) => [p.id, p]));
  const rows: CartRow[] = lines.flatMap((line) => {
    const product = byId.get(line.productId);
    if (!product) return [];
    return [
      {
        ...line,
        product,
        lineCents: toCents(product.price) * line.quantity,
        overStock: line.quantity > product.stock_quantity,
      },
    ];
  });

  return {
    rows,
    totalCents: rows.reduce((sum, row) => sum + row.lineCents, 0),
    hasStockIssues: rows.some((row) => row.overStock),
  };
}

export function toOrderLines(lines: CartLine[]): OrderLineInput[] {
  return lines.map((l) => ({ product: l.productId, quantity: l.quantity }));
}
