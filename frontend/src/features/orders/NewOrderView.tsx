"use client";

import Link from "next/link";
import { useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button, ButtonLink } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { AddToCartForm } from "@/features/orders/AddToCartForm";
import { createOrder, type Order } from "@/features/orders/api";
import { priceCart, toOrderLines, useCart } from "@/features/orders/cart";
import { CartTable } from "@/features/orders/CartTable";
import { listAllActiveProducts } from "@/features/products/api";
import { useApiQuery } from "@/hooks/useApiQuery";
import { errorList } from "@/lib/api-errors";
import { formatCents, formatMoney } from "@/lib/money";

export function NewOrderView() {
  const products = useApiQuery("order-form-products", listAllActiveProducts);
  const cart = useCart();
  const { rows, totalCents, hasStockIssues } = priceCart(cart.lines, products.data ?? []);

  const [errors, setErrors] = useState<string[]>([]);
  const [placed, setPlaced] = useState<Order | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function handleAdd(productId: number, quantity: number) {
    cart.add(productId, quantity);
    setPlaced(null);
    setErrors([]);
  }

  async function placeOrder() {
    setSubmitting(true);
    setErrors([]);
    try {
      setPlaced(await createOrder(toOrderLines(cart.lines)));
      cart.clear();
    } catch (err) {
      setErrors(errorList(err)); // e.g. stock changed since the page loaded
    } finally {
      setSubmitting(false);
      products.reload(); // show current stock either way
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="New order"
        actions={
          <ButtonLink href="/orders" variant="link">
            ← Back to orders
          </ButtonLink>
        }
      />

      {placed && (
        <Alert tone="success">
          Order #{placed.id} placed — total {formatMoney(placed.total)}. A confirmation email is on
          its way.{" "}
          <Link href="/orders" className="underline">
            View orders
          </Link>
        </Alert>
      )}
      {products.error && <Alert>{products.error}</Alert>}
      {errors.length > 0 && (
        <Alert>
          <ul className="list-inside list-disc">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </Alert>
      )}

      <AddToCartForm products={products.data} onAdd={handleAdd} />
      <CartTable rows={rows} onQuantityChange={cart.setQuantity} onRemove={cart.remove} />

      <div className="flex items-center justify-end gap-4">
        <span className="text-right text-sm text-gray-600">
          Estimated total{" "}
          <span className="text-lg font-semibold text-gray-900">{formatCents(totalCents)}</span>
          <span className="block text-xs text-gray-400">Final total is calculated by the server.</span>
        </span>
        <Button onClick={placeOrder} disabled={rows.length === 0 || hasStockIssues || submitting}>
          {submitting ? "Placing…" : "Place order"}
        </Button>
      </div>
    </div>
  );
}
