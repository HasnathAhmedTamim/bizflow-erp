"use client";

import { useState, type FormEvent } from "react";

import { fieldErrors } from "@/lib/api";
import { createProduct, updateProduct, type Product, type ProductInput } from "@/lib/products";

type Props = {
  product?: Product; // undefined -> create mode
  onSaved: (product: Product) => void;
  onCancel: () => void;
};

const EMPTY: ProductInput = {
  sku: "",
  name: "",
  description: "",
  price: "",
  stock_quantity: 0,
  is_active: true,
};

export function ProductForm({ product, onSaved, onCancel }: Props) {
  const [values, setValues] = useState<ProductInput>(
    product
      ? {
          sku: product.sku,
          name: product.name,
          description: product.description,
          price: product.price,
          stock_quantity: product.stock_quantity,
          is_active: product.is_active,
        }
      : EMPTY,
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  function update<K extends keyof ProductInput>(key: K, value: ProductInput[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const saved = product
        ? await updateProduct(product.id, values)
        : await createProduct(values);
      onSaved(saved);
    } catch (err) {
      setErrors(fieldErrors(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border bg-white p-5 shadow-sm">
      <h2 className="font-semibold">{product ? `Edit ${product.sku}` : "New product"}</h2>
      {errors.form && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{errors.form}</p>}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="SKU" error={errors.sku}>
          <input
            className="input"
            value={values.sku}
            onChange={(e) => update("sku", e.target.value)}
            required
          />
        </Field>
        <Field label="Name" error={errors.name}>
          <input
            className="input"
            value={values.name}
            onChange={(e) => update("name", e.target.value)}
            required
          />
        </Field>
        <Field label="Price" error={errors.price}>
          <input
            className="input"
            type="number"
            step="0.01"
            min="0"
            value={values.price}
            onChange={(e) => update("price", e.target.value)}
            required
          />
        </Field>
        <Field label="Stock" error={errors.stock_quantity}>
          <input
            className="input"
            type="number"
            min="0"
            value={values.stock_quantity}
            onChange={(e) => update("stock_quantity", Number(e.target.value))}
            required
          />
        </Field>
      </div>

      <Field label="Description" error={errors.description}>
        <textarea
          className="input"
          rows={2}
          value={values.description}
          onChange={(e) => update("description", e.target.value)}
        />
      </Field>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={values.is_active}
          onChange={(e) => update("is_active", e.target.checked)}
        />
        Active (visible to customers)
      </label>

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={saving}
          className="rounded bg-indigo-600 px-4 py-2 text-sm text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save"}
        </button>
        <button type="button" onClick={onCancel} className="rounded border px-4 py-2 text-sm">
          Cancel
        </button>
      </div>
    </form>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-sm">
      {label}
      <div className="mt-1">{children}</div>
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}
