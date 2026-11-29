"use client";

import { useState, type FormEvent } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import {
  createProduct,
  updateProduct,
  type Product,
  type ProductInput,
} from "@/features/products/api";
import { fieldErrors } from "@/lib/api-errors";

type Props = {
  /** undefined -> create mode */
  product?: Product;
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

function toInput(product: Product): ProductInput {
  const { sku, name, description, price, stock_quantity, is_active } = product;
  return { sku, name, description, price, stock_quantity, is_active };
}

export function ProductForm({ product, onSaved, onCancel }: Props) {
  const [values, setValues] = useState<ProductInput>(product ? toInput(product) : EMPTY);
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
      onSaved(product ? await updateProduct(product.id, values) : await createProduct(values));
    } catch (err) {
      setErrors(fieldErrors(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border bg-white p-5 shadow-sm">
      <h2 className="font-semibold">{product ? `Edit ${product.sku}` : "New product"}</h2>
      {errors.form && <Alert>{errors.form}</Alert>}

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="SKU" error={errors.sku}>
          <input
            className="input"
            value={values.sku}
            onChange={(e) => update("sku", e.target.value)}
            required
          />
        </FormField>
        <FormField label="Name" error={errors.name}>
          <input
            className="input"
            value={values.name}
            onChange={(e) => update("name", e.target.value)}
            required
          />
        </FormField>
        <FormField label="Price" error={errors.price}>
          <input
            className="input"
            type="number"
            step="0.01"
            min="0"
            value={values.price}
            onChange={(e) => update("price", e.target.value)}
            required
          />
        </FormField>
        <FormField label="Stock" error={errors.stock_quantity}>
          <input
            className="input"
            type="number"
            min="0"
            value={values.stock_quantity}
            onChange={(e) => update("stock_quantity", Number(e.target.value))}
            required
          />
        </FormField>
      </div>

      <FormField label="Description" error={errors.description}>
        <textarea
          className="input"
          rows={2}
          value={values.description}
          onChange={(e) => update("description", e.target.value)}
        />
      </FormField>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={values.is_active}
          onChange={(e) => update("is_active", e.target.checked)}
        />
        Active (visible to customers)
      </label>

      <div className="flex gap-2">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save"}
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
