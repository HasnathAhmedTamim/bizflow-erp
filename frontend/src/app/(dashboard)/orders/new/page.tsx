"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";

import { ApiError } from "@/lib/api";
import { createOrder, formatCents, orderErrors, toCents, type Order } from "@/lib/orders";
import { listAllActiveProducts, type Product } from "@/lib/products";

type Line = { productId: number; quantity: number };

export default function NewOrderPage() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [version, setVersion] = useState(0); // bump to reload stock after an order
  const [lines, setLines] = useState<Line[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [qty, setQty] = useState(1);
  const [errors, setErrors] = useState<string[]>([]);
  const [placed, setPlaced] = useState<Order | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    listAllActiveProducts()
      .then((list) => {
        if (!cancelled) setProducts(list);
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(err instanceof ApiError ? err.message : "Could not load products.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [version]);

  const byId = new Map((products ?? []).map((p) => [p.id, p]));
  const rows = lines.flatMap((line) => {
    const product = byId.get(line.productId);
    return product ? [{ ...line, product, cents: toCents(product.price) * line.quantity }] : [];
  });
  const totalCents = rows.reduce((sum, row) => sum + row.cents, 0);
  const overStock = rows.filter((row) => row.quantity > row.product.stock_quantity);

  function addLine(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const productId = Number(selectedId);
    if (!productId || qty < 1) return;
    setLines((prev) =>
      prev.some((l) => l.productId === productId)
        ? prev.map((l) => (l.productId === productId ? { ...l, quantity: l.quantity + qty } : l))
        : [...prev, { productId, quantity: qty }],
    );
    setSelectedId("");
    setQty(1);
    setPlaced(null);
    setErrors([]);
  }

  function setLineQuantity(productId: number, quantity: number) {
    setLines((prev) =>
      prev.map((l) => (l.productId === productId ? { ...l, quantity: Math.max(1, quantity) } : l)),
    );
  }

  function removeLine(productId: number) {
    setLines((prev) => prev.filter((l) => l.productId !== productId));
  }

  async function placeOrder() {
    setSubmitting(true);
    setErrors([]);
    try {
      const order = await createOrder(
        lines.map((l) => ({ product: l.productId, quantity: l.quantity })),
      );
      setPlaced(order);
      setLines([]);
    } catch (err) {
      setErrors(orderErrors(err));
    } finally {
      setSubmitting(false);
      setVersion((v) => v + 1); // refresh stock either way
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center">
        <h1 className="mr-auto text-2xl font-semibold">New order</h1>
        <Link href="/orders" className="text-sm text-indigo-600 hover:underline">
          ← Back to orders
        </Link>
      </div>

      {placed && (
        <p className="rounded bg-green-50 p-3 text-sm text-green-800">
          Order #{placed.id} placed — total ${placed.total}. A confirmation email is on its way.{" "}
          <Link href="/orders" className="underline">
            View orders
          </Link>
        </p>
      )}
      {loadError && <p className="rounded bg-red-50 p-3 text-sm text-red-700">{loadError}</p>}
      {errors.length > 0 && (
        <ul className="list-inside list-disc rounded bg-red-50 p-3 text-sm text-red-700">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}

      <form
        onSubmit={addLine}
        className="flex flex-wrap items-end gap-3 rounded-lg border bg-white p-4"
      >
        <label className="min-w-[16rem] flex-1 text-sm">
          Product
          <select
            className="input mt-1"
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            disabled={!products}
            required
          >
            <option value="">{products ? "Select a product…" : "Loading…"}</option>
            {products?.map((p) => (
              <option key={p.id} value={p.id} disabled={p.stock_quantity === 0}>
                {p.name} ({p.sku}) — ${p.price} ·{" "}
                {p.stock_quantity === 0 ? "out of stock" : `${p.stock_quantity} in stock`}
              </option>
            ))}
          </select>
        </label>
        <label className="w-24 text-sm">
          Qty
          <input
            className="input mt-1"
            type="number"
            min={1}
            max={1000}
            value={qty}
            onChange={(e) => setQty(Number(e.target.value))}
            required
          />
        </label>
        <button type="submit" className="rounded border px-4 py-2 text-sm hover:bg-gray-50">
          Add
        </button>
      </form>

      <div className="overflow-x-auto rounded-lg border bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3 text-right">Unit price</th>
              <th className="px-4 py-3 text-right">Qty</th>
              <th className="px-4 py-3 text-right">Line total</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.productId} className="border-b last:border-0">
                <td className="px-4 py-3">
                  {row.product.name}{" "}
                  <span className="font-mono text-xs text-gray-400">{row.product.sku}</span>
                  {row.quantity > row.product.stock_quantity && (
                    <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
                      only {row.product.stock_quantity} in stock
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-right">${row.product.price}</td>
                <td className="px-4 py-3 text-right">
                  <input
                    className="input w-20 text-right"
                    type="number"
                    min={1}
                    value={row.quantity}
                    onChange={(e) => setLineQuantity(row.productId, Number(e.target.value))}
                  />
                </td>
                <td className="px-4 py-3 text-right">{formatCents(row.cents)}</td>
                <td className="px-4 py-3 text-right">
                  <button
                    className="text-gray-500 hover:text-red-600"
                    onClick={() => removeLine(row.productId)}
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                  Your cart is empty. Add a product above.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-end gap-4">
        <span className="text-sm text-gray-600">
          Estimated total{" "}
          <span className="text-lg font-semibold text-gray-900">{formatCents(totalCents)}</span>
          <span className="block text-xs text-gray-400">Final total is calculated by the server.</span>
        </span>
        <button
          onClick={placeOrder}
          disabled={rows.length === 0 || overStock.length > 0 || submitting}
          className="rounded bg-indigo-600 px-5 py-2 text-sm text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {submitting ? "Placing…" : "Place order"}
        </button>
      </div>
    </div>
  );
}
