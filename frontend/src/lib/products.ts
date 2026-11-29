import { apiFetch, type Paginated } from "@/lib/api";

export type Product = {
  id: number;
  sku: string;
  name: string;
  description: string;
  price: string; // DRF sends Decimal as string -> no float rounding errors
  stock_quantity: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type ProductInput = Pick<
  Product,
  "sku" | "name" | "description" | "price" | "stock_quantity" | "is_active"
>;

export type ProductQuery = {
  search?: string;
  page?: number;
  ordering?: string;
  activeOnly?: boolean;
};

export function listProducts(query: ProductQuery = {}): Promise<Paginated<Product>> {
  const params = new URLSearchParams();
  if (query.search) params.set("search", query.search);
  if (query.page && query.page > 1) params.set("page", String(query.page));
  if (query.ordering) params.set("ordering", query.ordering);
  if (query.activeOnly) params.set("is_active", "true");
  const qs = params.toString();
  return apiFetch<Paginated<Product>>(`/products/${qs ? `?${qs}` : ""}`);
}

/** Walk all pages. Fine for an MVP catalogue; a large catalogue would use search-as-you-type. */
export async function listAllActiveProducts(): Promise<Product[]> {
  const all: Product[] = [];
  for (let page = 1; ; page++) {
    const res = await listProducts({ page, ordering: "name", activeOnly: true });
    all.push(...res.results);
    if (!res.next) return all;
  }
}

export function createProduct(data: ProductInput): Promise<Product> {
  return apiFetch<Product>("/products/", { method: "POST", body: JSON.stringify(data) });
}

export function updateProduct(id: number, data: Partial<ProductInput>): Promise<Product> {
  return apiFetch<Product>(`/products/${id}/`, { method: "PATCH", body: JSON.stringify(data) });
}
