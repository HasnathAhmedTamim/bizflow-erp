import { api, withQuery, type Paginated } from "@/lib/api-client";

/** Mirrors backend `ProductSerializer`. Decimals arrive as strings (no float rounding). */
export type Product = {
  id: number;
  sku: string;
  name: string;
  description: string;
  price: string;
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
  /** Staff see inactive products too; set this to show active ones only. */
  activeOnly?: boolean;
};

export function listProducts(query: ProductQuery = {}): Promise<Paginated<Product>> {
  return api.get(
    withQuery("/products/", {
      search: query.search,
      page: query.page,
      ordering: query.ordering,
      is_active: query.activeOnly ? "true" : undefined,
    }),
  );
}

/** Walk all pages. Fine for an MVP catalogue; a large one would use search-as-you-type. */
export async function listAllActiveProducts(): Promise<Product[]> {
  const all: Product[] = [];
  for (let page = 1; ; page++) {
    const res = await listProducts({ page, ordering: "name", activeOnly: true });
    all.push(...res.results);
    if (!res.next) return all;
  }
}

export function createProduct(data: ProductInput): Promise<Product> {
  return api.post("/products/", data);
}

export function updateProduct(id: number, data: Partial<ProductInput>): Promise<Product> {
  return api.patch(`/products/${id}/`, data);
}
